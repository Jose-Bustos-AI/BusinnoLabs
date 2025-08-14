# Configuración Local - Businnovalabs

## Prerrequisitos

- Node.js 18+ 
- PostgreSQL 14+
- Git
- Cuenta de Stripe (modo test)
- Cuenta de SendGrid (opcional)

## Instalación Paso a Paso

### 1. Clonar el Repositorio

```bash
git clone https://github.com/tu-usuario/businnovalabs.git
cd businnovalabs
```

### 2. Instalar Dependencias

```bash
npm install
```

### 3. Configurar Base de Datos

**Opción A: PostgreSQL Local**
```bash
# Crear base de datos
createdb businnovalabs

# Configurar DATABASE_URL
export DATABASE_URL="postgres://tu_usuario:tu_password@localhost:5432/businnovalabs"
```

**Opción B: Docker Compose**
```bash
docker-compose up -d db
```

### 4. Configurar Variables de Entorno

```bash
# Copiar template
cp .env.example .env

# Editar .env con tus valores reales
nano .env
```

**Variables críticas a configurar:**
- `DATABASE_URL`: URL de conexión a PostgreSQL
- `STRIPE_SECRET_KEY`: Clave secreta de Stripe (sk_test_...)
- `VITE_STRIPE_PUBLIC_KEY`: Clave pública de Stripe (pk_test_...)
- `SESSION_SECRET`: Clave secreta para sesiones (32+ caracteres)
- `SENDGRID_API_KEY`: Clave API de SendGrid (opcional)

### 5. Inicializar Base de Datos

```bash
# Ejecutar migraciones
npm run db:push

# Cargar datos de ejemplo
npm run db:seed
```

### 6. Iniciar la Aplicación

```bash
npm run dev
```

La aplicación estará disponible en: http://localhost:5000

## Cuentas de Prueba

**Admin:**
- Email: admin@businnovalabs.com
- Password: admin123

**Usuario de prueba:**
- Email: test@example.com
- Password: test123

## Verificación de la Instalación

### Checklist Básico

- [ ] ✅ Aplicación carga en http://localhost:5000
- [ ] ✅ Catálogo de productos visible
- [ ] ✅ Registro de usuario funciona
- [ ] ✅ Login/logout funciona
- [ ] ✅ Panel admin accesible en /admin
- [ ] ✅ Stripe checkout funciona con tarjetas de prueba
- [ ] ✅ Emails de verificación se envían (check logs si no hay SendGrid)

### Pruebas de Pago (Stripe Test)

Usa estas tarjetas de prueba:
- **Éxito:** 4242 4242 4242 4242
- **Rechazada:** 4000 0000 0000 0002
- **Requiere SCA:** 4000 0025 0000 3155

## Solución de Problemas

### Error de Conexión a Base de Datos
```bash
# Verificar que PostgreSQL esté corriendo
pg_isready

# Verificar conexión
psql $DATABASE_URL -c "SELECT 1;"
```

### Error de Migraciones
```bash
# Resetear base de datos completa
npm run db:reset
```

### Stripe Webhooks (Desarrollo Local)

Para probar webhooks en desarrollo local:

```bash
# Instalar Stripe CLI
stripe listen --forward-to localhost:5000/api/stripe/webhook

# Copiar webhook secret al .env
STRIPE_WEBHOOK_SECRET=whsec_xxxxx
```

### Logs de Desarrollo

```bash
# Logs de servidor
npm run dev

# Logs de base de datos
tail -f /usr/local/var/log/postgres.log

# Logs de Stripe (si usas CLI)
stripe logs tail
```

## Comandos Útiles

```bash
# Resetear datos manteniendo schema
npm run db:seed

# Generar nueva migración
npm run db:generate

# Ver estado de migraciones
npm run db:check

# Linting y formato
npm run lint
npm run format

# Build para producción
npm run build
```

## Siguiente Paso

Una vez que tengas todo funcionando localmente, consulta [DEPLOY_REPLIT.md](./DEPLOY_REPLIT.md) para desplegar en producción.