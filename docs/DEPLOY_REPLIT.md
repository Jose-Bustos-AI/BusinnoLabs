# Despliegue en Replit - Businnovalabs

## Configuración de Despliegue

### 1. Preparar el Proyecto

#### Fork o Import del Repositorio
1. Ve a [Replit](https://replit.com)
2. Crea nuevo Repl: "Import from GitHub"
3. URL: `https://github.com/tu-usuario/businnovalabs`
4. Selecciona template: "Node.js"

#### Configurar Base de Datos
1. En Replit, ve a "Tools" → "Database"
2. Crea una nueva base PostgreSQL
3. Copia la `DATABASE_URL` generada

### 2. Variables de Entorno (Secrets)

En Replit, ve a "Tools" → "Secrets" y añade:

```env
# Aplicación
NODE_ENV=production
APP_BASE_URL=https://tu-proyecto.tu-usuario.replit.app
PORT=5000

# Base de Datos (copiada de Replit Database)
DATABASE_URL=postgresql://usuario:password@host:port/database?sslmode=require

# Stripe (LIVE keys para producción)
STRIPE_SECRET_KEY=STRIPE_SECRET_KEY_HERE
STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET_HERE
VITE_STRIPE_PUBLIC_KEY=STRIPE_PUBLISHABLE_KEY_HERE

# SendGrid
SENDGRID_API_KEY=SENDGRID_API_KEY_HERE

# Seguridad
SESSION_SECRET=change-me-to-a-secure-32-character-minimum-secret-key
```

### 3. Configurar Stripe Webhooks

#### En Stripe Dashboard:
1. Ve a "Developers" → "Webhooks"
2. Crea nuevo endpoint
3. URL: `https://tu-proyecto.tu-usuario.replit.app/api/stripe/webhook`
4. Eventos a escuchar:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
5. Copia el "Webhook Secret" a `STRIPE_WEBHOOK_SECRET`

### 4. Inicializar Base de Datos

En la consola de Replit:

```bash
# Aplicar schema
npm run db:push

# Cargar datos de ejemplo
npm run db:seed
```

### 5. Deploy Automático

#### Configurar Replit Deploy
1. Ve a "Deployment"
2. Haz clic en "Deploy"
3. Tu app estará disponible en: `https://tu-proyecto.tu-usuario.replit.app`

#### Verificar Deployment
- [ ] App carga correctamente
- [ ] Base de datos conectada
- [ ] Stripe checkout funciona
- [ ] Emails se envían (SendGrid)
- [ ] Admin panel accesible

### 6. Configuración de Dominio Personalizado

#### Con Dominio Propio
1. En Replit Deploy, ve a "Custom Domains"
2. Añade tu dominio (ej: `businnovalabs.com`)
3. Configura DNS según instrucciones
4. Actualiza `APP_BASE_URL` al nuevo dominio

### 7. Monitoreo y Logs

#### Ver Logs de Aplicación
```bash
# En consola de Replit
tail -f ~/.replit/logs/app.log
```

#### Logs de Base de Datos
- Consultas lentas en Dashboard de Neon/PostgreSQL
- Métricas de uso de conexiones

#### Stripe Logs
- Dashboard de Stripe → "Logs"
- Verificar webhooks se están recibiendo

### 8. Mantenimiento

#### Backup de Base de Datos
```bash
# Hacer backup
pg_dump $DATABASE_URL > backup-$(date +%Y%m%d).sql

# Subir a Replit Storage o external
curl -X POST -F "file=@backup.sql" https://storage-service.com
```

#### Actualizar Código
1. Push cambios a GitHub
2. En Replit: "Pull from GitHub"
3. Restart automático del deploy

### 9. Escalabilidad y Performance

#### Optimizaciones
- [ ] Habilitar CDN para assets estáticos
- [ ] Configurar Redis para sesiones (si es necesario)
- [ ] Optimizar queries de base de datos
- [ ] Implementar rate limiting

#### Monitoreo de Métricas
- Response times en Replit Analytics
- Uso de memoria y CPU
- Conexiones de base de datos activas

### 10. Troubleshooting Común

#### App No Inicia
```bash
# Verificar variables de entorno
echo $DATABASE_URL
echo $STRIPE_SECRET_KEY

# Verificar conexión a BD
psql $DATABASE_URL -c "SELECT 1;"

# Logs de error
cat ~/.replit/logs/app.log
```

#### Error de Stripe
- Verificar webhook URL es accesible
- Comprobar STRIPE_WEBHOOK_SECRET correcto
- Logs de Stripe Dashboard

#### Error de Base de Datos
```bash
# Verificar conectividad
pg_isready -d $DATABASE_URL

# Verificar tablas existen
psql $DATABASE_URL -c "\dt"

# Re-aplicar schema si es necesario  
npm run db:push
```

#### Error de Email (SendGrid)
- Verificar API key válida
- Comprobar dominio verificado en SendGrid
- Check sender authentication

### 11. Configuración de Producción

#### Checklist Pre-Launch
- [ ] Variables de entorno configuradas
- [ ] Base de datos inicializada
- [ ] Stripe webhooks configurados
- [ ] SendGrid configurado y verificado
- [ ] Dominio personalizado configurado
- [ ] SSL habilitado (automático en Replit)
- [ ] Tests de smoke ejecutados
- [ ] Backup inicial realizado

#### Post-Launch
- [ ] Monitor logs por errores
- [ ] Verificar métricas de performance
- [ ] Confirmar pagos funcionan correctamente
- [ ] Test del flujo completo usuario

### 12. Diferencias con Desarrollo Local

| Aspecto | Local | Replit |
|---------|-------|--------|
| Base de Datos | PostgreSQL local | Neon PostgreSQL |
| Variables | `.env` file | Replit Secrets |
| SSL | No | Automático |
| Dominio | localhost:5000 | .replit.app |
| Logs | Console | Replit Logs |
| Backup | Manual | Neon automático |

### 13. Costos y Recursos

#### Replit Pricing
- **Hacker Plan**: $7/mes - Para desarrollo
- **Pro Plan**: $20/mes - Para producción pequeña
- **Teams**: $35/mes - Para equipos

#### Servicios Externos
- **Neon PostgreSQL**: Free tier disponible
- **Stripe**: 2.9% + 30¢ por transacción
- **SendGrid**: 100 emails/día gratis

### 14. Backup y Recuperación

#### Backup Automático
```bash
#!/bin/bash
# Script para backup automático
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump $DATABASE_URL > "backup_$DATE.sql"

# Opcional: subir a cloud storage
# aws s3 cp "backup_$DATE.sql" s3://tu-bucket/backups/
```

#### Plan de Recuperación
1. **Código**: Restaurar desde GitHub
2. **Base de Datos**: Restaurar desde backup más reciente
3. **Variables**: Reconfigurar Secrets en Replit
4. **Stripe**: Verificar webhooks funcionan

El despliegue en Replit es ideal para equipos pequeños y medianos que buscan simplicidad y rapidez, con la escalabilidad de poder migrar a infraestructura más robusta cuando sea necesario.