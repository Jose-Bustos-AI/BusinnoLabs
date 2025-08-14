# Despliegue con Docker - Businnovalabs

## Configuración con Docker Compose

### 1. Preparación del Entorno

#### Clonar Repositorio
```bash
git clone https://github.com/tu-usuario/businnovalabs.git
cd businnovalabs
```

#### Configurar Variables de Entorno
```bash
# Copiar template
cp .env.example .env

# Editar con valores reales
nano .env
```

**Variables críticas para Docker:**
```env
NODE_ENV=production
APP_BASE_URL=https://tu-dominio.com
DATABASE_URL=postgres://postgres:postgres@db:5432/businnovalabs
REDIS_URL=redis://redis:6379

# Stripe
STRIPE_SECRET_KEY=STRIPE_SECRET_KEY_HERE
STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET_HERE
VITE_STRIPE_PUBLIC_KEY=STRIPE_PUBLISHABLE_KEY_HERE

# SendGrid
SENDGRID_API_KEY=SENDGRID_API_KEY_HERE

# Seguridad
SESSION_SECRET=change-me-to-a-secure-32-character-minimum-secret-key
```

### 2. Despliegue Local (Desarrollo)

#### Iniciar Servicios
```bash
# Construir e iniciar todos los servicios
docker-compose up -d

# Ver logs en tiempo real
docker-compose logs -f app

# Ver estado de servicios
docker-compose ps
```

#### Verificar Instalación
```bash
# Test de conectividad
curl http://localhost:5000/api/products

# Verificar base de datos
docker-compose exec db psql -U postgres -d businnovalabs -c "SELECT COUNT(*) FROM products;"

# Verificar Redis
docker-compose exec redis redis-cli ping
```

### 3. Despliegue en Producción

#### Preparar Servidor
```bash
# En tu servidor (Ubuntu/Debian)
sudo apt update
sudo apt install docker.io docker-compose nginx certbot

# Crear usuario para la aplicación
sudo useradd -m -s /bin/bash businnova
sudo usermod -aG docker businnova
```

#### Configurar Nginx (Reverse Proxy)
```nginx
# /etc/nginx/sites-available/businnovalabs
server {
    listen 80;
    server_name tu-dominio.com www.tu-dominio.com;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name tu-dominio.com www.tu-dominio.com;
    
    # SSL certificates (Certbot)
    ssl_certificate /etc/letsencrypt/live/tu-dominio.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/tu-dominio.com/privkey.pem;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
    # Proxy to Docker container
    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # Static files (opcional - para optimizar)
    location /assets {
        proxy_pass http://127.0.0.1:5000;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

#### Habilitar Nginx
```bash
sudo ln -s /etc/nginx/sites-available/businnovalabs /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### Configurar SSL
```bash
sudo certbot --nginx -d tu-dominio.com -d www.tu-dominio.com
```

### 4. Docker Compose para Producción

#### docker-compose.prod.yml
```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    restart: always
    environment:
      POSTGRES_DB: businnovalabs
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backup:/backup
    networks:
      - internal

  redis:
    image: redis:7-alpine
    restart: always
    volumes:
      - redis_data:/data
    networks:
      - internal

  app:
    build: .
    restart: always
    ports:
      - "127.0.0.1:5000:5000"  # Solo localhost
    environment:
      NODE_ENV: production
      DATABASE_URL: postgres://${DB_USER}:${DB_PASSWORD}@db:5432/businnovalabs
      REDIS_URL: redis://redis:6379
      STRIPE_SECRET_KEY: ${STRIPE_SECRET_KEY}
      STRIPE_WEBHOOK_SECRET: ${STRIPE_WEBHOOK_SECRET}
      VITE_STRIPE_PUBLIC_KEY: ${VITE_STRIPE_PUBLIC_KEY}
      SENDGRID_API_KEY: ${SENDGRID_API_KEY}
      SESSION_SECRET: ${SESSION_SECRET}
      APP_BASE_URL: ${APP_BASE_URL}
    volumes:
      - attached_assets:/app/attached_assets
      - logs:/app/logs
    depends_on:
      - db
      - redis
    networks:
      - internal
    
  # Backup service
  backup:
    image: postgres:15-alpine
    restart: "no"
    environment:
      PGPASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backup:/backup
    command: |
      sh -c "
        pg_dump -h db -U ${DB_USER} -d businnovalabs > /backup/backup_$$(date +%Y%m%d_%H%M%S).sql
        find /backup -name '*.sql' -mtime +7 -delete
      "
    depends_on:
      - db
    networks:
      - internal

volumes:
  postgres_data:
  redis_data:
  attached_assets:
  logs:

networks:
  internal:
    driver: bridge
```

### 5. Scripts de Gestión

#### deploy.sh
```bash
#!/bin/bash
set -e

echo "🚀 Deploying Businnovalabs..."

# Pull latest changes
git pull origin main

# Build new image
docker-compose -f docker-compose.prod.yml build --no-cache

# Stop old containers
docker-compose -f docker-compose.prod.yml down

# Start new containers
docker-compose -f docker-compose.prod.yml up -d

# Wait for app to be ready
echo "⏳ Waiting for application to start..."
for i in {1..30}; do
  if curl -f http://localhost:5000/api/products > /dev/null 2>&1; then
    echo "✅ Application is ready!"
    break
  fi
  sleep 2
done

echo "🎉 Deployment completed!"
```

#### backup.sh
```bash
#!/bin/bash
set -e

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="backup/backup_$DATE.sql"

echo "📦 Creating backup..."

# Create backup
docker-compose -f docker-compose.prod.yml exec -T db pg_dump -U postgres businnovalabs > $BACKUP_FILE

# Compress backup
gzip $BACKUP_FILE

# Upload to S3 (opcional)
# aws s3 cp $BACKUP_FILE.gz s3://tu-bucket/backups/

echo "✅ Backup created: $BACKUP_FILE.gz"
```

#### restore.sh
```bash
#!/bin/bash
set -e

if [ -z "$1" ]; then
  echo "Usage: ./restore.sh <backup_file>"
  exit 1
fi

BACKUP_FILE=$1

echo "⚠️  Restoring from backup: $BACKUP_FILE"
echo "This will overwrite the current database!"
read -p "Continue? (y/N) " -n 1 -r
echo

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Aborted."
  exit 1
fi

# Stop app
docker-compose -f docker-compose.prod.yml stop app

# Restore database
if [[ $BACKUP_FILE == *.gz ]]; then
  gunzip -c $BACKUP_FILE | docker-compose -f docker-compose.prod.yml exec -T db psql -U postgres -d businnovalabs
else
  docker-compose -f docker-compose.prod.yml exec -T db psql -U postgres -d businnovalabs < $BACKUP_FILE
fi

# Restart app
docker-compose -f docker-compose.prod.yml start app

echo "✅ Database restored successfully!"
```

### 6. Monitoreo y Logs

#### Ver Logs
```bash
# Logs de aplicación
docker-compose -f docker-compose.prod.yml logs -f app

# Logs de base de datos
docker-compose -f docker-compose.prod.yml logs -f db

# Logs de Nginx
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

#### Métricas con Docker Stats
```bash
# Uso de recursos
docker stats

# Específico de la app
docker stats businnovalabs_app
```

### 7. Mantenimiento

#### Actualizar Aplicación
```bash
# Script automatizado
./deploy.sh

# Manual
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d --build
```

#### Limpiar Recursos Docker
```bash
# Limpiar imágenes no usadas
docker image prune -f

# Limpiar todo no usado
docker system prune -f

# Ver uso de espacio
docker system df
```

#### Backup Automático
```bash
# Cron job para backup diario
# crontab -e
0 2 * * * /path/to/businnovalabs/backup.sh
```

### 8. Escalabilidad

#### Load Balancer con Nginx
```nginx
upstream businnovalabs {
    server 127.0.0.1:5000;
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
}

server {
    # ... ssl config ...
    
    location / {
        proxy_pass http://businnovalabs;
        # ... proxy headers ...
    }
}
```

#### Docker Swarm (Cluster)
```yaml
# docker-compose.swarm.yml
version: '3.8'

services:
  app:
    # ... config ...
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s
      restart_policy:
        condition: on-failure
```

### 9. Seguridad

#### Firewall
```bash
# UFW (Ubuntu)
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

#### Docker Security
```yaml
# En docker-compose.prod.yml
services:
  app:
    security_opt:
      - no-new-privileges:true
    read_only: true
    tmpfs:
      - /tmp
    user: "1001:1001"
```

### 10. Troubleshooting

#### Problemas Comunes
```bash
# Container no inicia
docker-compose -f docker-compose.prod.yml logs app

# Base de datos no conecta
docker-compose -f docker-compose.prod.yml exec db psql -U postgres -d businnovalabs -c "SELECT 1;"

# Puerto ocupado
sudo lsof -i :5000

# Espacio en disco
df -h
docker system df
```

#### Health Checks
```bash
# Test de endpoints
curl -I https://tu-dominio.com/api/products
curl -X POST https://tu-dominio.com/api/auth/login

# Test de base de datos
docker-compose -f docker-compose.prod.yml exec app node -e "console.log('DB test:', require('./dist/server/storage.js'))"
```

El despliegue con Docker ofrece un entorno consistente y escalable, ideal para producción robusta y equipos que requieren control total sobre la infraestructura.