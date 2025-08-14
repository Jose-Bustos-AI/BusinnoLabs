# Variables de Entorno - Businnovalabs

## Visión General

Businnovalabs utiliza variables de entorno para configurar diferentes aspectos de la aplicación. Esta documentación detalla todas las variables disponibles, validaciones automáticas y configuración por entorno.

## Variables de Entorno

| Variable | Tipo | Obligatoria | Descripción | Ejemplo Dev | Valor Recomendado |
|----------|------|-------------|-------------|-------------|-------------------|
| `NODE_ENV` | string | ✅ | Entorno de ejecución | `development` | `development`/`production` |
| `APP_BASE_URL` | URL | ✅ | URL base pública | `http://localhost:5000` | Tu dominio público |
| `PORT` | number | ⚠️ | Puerto del servidor | `5000` | `5000` (Replit/Docker) |
| | | | | | |
| **Base de Datos** | | | | | |
| `DATABASE_URL` | URL | ✅* | Cadena PostgreSQL completa | `postgres://postgres:postgres@localhost:5432/businnovalabs` | Tu cadena de BD |
| `PGHOST` | string | ✅* | Host de PostgreSQL | `localhost` | IP/dominio de BD |
| `PGPORT` | number | ✅* | Puerto de PostgreSQL | `5432` | `5432` |
| `PGUSER` | string | ✅* | Usuario de BD | `postgres` | Usuario específico |
| `PGPASSWORD` | string | ✅* | Contraseña de BD | `postgres` | Contraseña segura |
| `PGDATABASE` | string | ✅* | Nombre de BD | `businnovalabs` | Nombre de tu BD |
| | | | | | |
| **Stripe** | | | | | |
| `STRIPE_SECRET_KEY` | string | ✅ | Clave secreta Stripe | `sk_test_...` | Test: `sk_test_` / Prod: `sk_live_` |
| `STRIPE_WEBHOOK_SECRET` | string | ✅ | Secreto webhook | `whsec_...` | Desde Stripe Dashboard |
| `VITE_STRIPE_PUBLIC_KEY` | string | ✅ | Clave pública (frontend) | `pk_test_...` | Test: `pk_test_` / Prod: `pk_live_` |
| | | | | | |
| **Email** | | | | | |
| `SENDGRID_API_KEY` | string | ⚠️ | API key SendGrid | `SENDGRID_API_KEY_HERE` | Desde SendGrid panel |
| | | | | | |
| **Seguridad** | | | | | |
| `SESSION_SECRET` | string | ✅ | Clave firma sesiones | `change-me-32-chars-min` | 32+ caracteres aleatorios |
| | | | | | |
| **Flags de Auth** | | | | | |
| `ENABLE_EMAIL_VERIFICATION` | boolean | ⚠️ | Activar verificación email | `false` | `false` dev / `true` prod |
| `ALLOW_DEV_VERIFY_SELF` | boolean | ⚠️ | Auto-verificación dev | `true` | `true` dev / `false` prod |
| | | | | | |
| **Admin Default** | | | | | |
| `ADMIN_EMAIL` | email | ⚠️ | Email admin por defecto | `admin@businnovalabs.com` | Tu email admin |
| `ADMIN_PASSWORD` | string | ⚠️ | Contraseña admin default | `change-me-secure-password` | Contraseña segura |

**Leyenda:**
- ✅ = Obligatoria siempre
- ✅* = Obligatoria (DATABASE_URL O todos los PG*)
- ⚠️ = Opcional (funcionalidad limitada si falta)

## Configuración de Base de Datos

El sistema soporta dos formas de configurar PostgreSQL:

### Opción A: URL Única (Recomendado)
```env
DATABASE_URL=postgres://usuario:contraseña@host:puerto/basedatos
```

### Opción B: Componentes Separados
```env
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=postgres
PGDATABASE=businnovalabs
```

**Nota:** Si `DATABASE_URL` existe, se usa directamente. Si no, se construye automáticamente con los componentes PG*.

## Configuración por Entorno

### 🔧 Desarrollo Local
```env
# App
NODE_ENV=development
APP_BASE_URL=http://localhost:5000
PORT=5000

# Database
DATABASE_URL=postgres://postgres:postgres@localhost:5432/businnovalabs

# Stripe (SOLO test keys)
STRIPE_SECRET_KEY=STRIPE_SECRET_KEY_HERE
STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET_HERE
VITE_STRIPE_PUBLIC_KEY=STRIPE_PUBLISHABLE_KEY_HERE

# Email (opcional)
SENDGRID_API_KEY=SENDGRID_API_KEY_HERE

# Security
SESSION_SECRET=change-me-to-a-secure-32-character-minimum-secret-key

# Auth flags
ENABLE_EMAIL_VERIFICATION=false
ALLOW_DEV_VERIFY_SELF=true

# Admin
ADMIN_EMAIL=admin@businnovalabs.com
ADMIN_PASSWORD=change-me-secure-password
```

### 🚀 Producción
```env
# App
NODE_ENV=production
APP_BASE_URL=https://businnovalabs.com
PORT=5000

# Database (PostgreSQL en la nube)
DATABASE_URL=postgres://usuario:contraseña@host.provider.com:5432/businnovalabs_prod

# Stripe (LIVE keys)
STRIPE_SECRET_KEY=STRIPE_SECRET_KEY_HERE
STRIPE_WEBHOOK_SECRET=STRIPE_WEBHOOK_SECRET_HERE
VITE_STRIPE_PUBLIC_KEY=STRIPE_PUBLISHABLE_KEY_HERE

# Email
SENDGRID_API_KEY=SENDGRID_API_KEY_HERE

# Security (CRUCIAL: generar nueva clave aleatoria)
SESSION_SECRET=change-me-to-a-secure-64-character-minimum-secret-key-for-production

# Auth (activar verificaciones)
ENABLE_EMAIL_VERIFICATION=true
ALLOW_DEV_VERIFY_SELF=false

# Admin (cambiar credenciales)
ADMIN_EMAIL=admin@tudominio.com
ADMIN_PASSWORD=change-me-to-super-secure-production-password
```

## Despliegue en Plataformas

### Replit
1. Ve a "Tools" → "Secrets"
2. Añade cada variable individualmente
3. No incluyas el archivo `.env` en Replit

### Vercel
1. Ve a "Project Settings" → "Environment Variables"
2. Añade cada variable con su valor
3. Selecciona los entornos apropiados (Production, Preview, Development)

### Hostinger/VPS con PM2
1. Crea archivo `.env` en el servidor:
   ```bash
   nano /path/to/app/.env
   ```
2. Añade todas las variables
3. Configura PM2 para usar el archivo:
   ```bash
   pm2 start ecosystem.config.js
   ```

### Docker
1. Usa `docker-compose.yml` con sección `environment:`
2. O crea archivo `.env` que Docker Compose carga automáticamente
3. Para producción, usa Docker secrets

## Validación Automática

### Startup Validation
El sistema valida automáticamente al iniciar:

```typescript
// server/config.ts - Validación con Zod
- ✅ Formatos correctos (URLs, emails, prefijos Stripe)
- ✅ Longitudes mínimas (SESSION_SECRET >= 32 chars)
- ✅ Variables obligatorias según entorno
- ✅ Construcción automática de DATABASE_URL
- ❌ Prevención de claves LIVE en desarrollo
```

### Script de Verificación
```bash
# Verificar configuración actual
npm run env:check

# Salida ejemplo:
# 🔍 Checking environment variables (development mode)...
# ✅ Required Variables:
# ✅ NODE_ENV: Set
# ✅ APP_BASE_URL: Set
# ✅ Database: Using single URL format
# ⚠️  Optional Variables:
# ⚠️  SENDGRID_API_KEY: Not set - SendGrid API key for email sending
```

## Seguridad y Mejores Prácticas

### 🔐 Claves de Stripe

| Entorno | Secret Key | Public Key | ¿Cuándo usar? |
|---------|------------|------------|---------------|
| **Development** | `sk_test_...` | `pk_test_...` | Desarrollo local, testing |
| **Staging** | `sk_test_...` | `pk_test_...` | Pruebas pre-producción |
| **Production** | `sk_live_...` | `pk_live_...` | Solo en producción real |

**⚠️ Protección Automática:** El sistema aborta si detecta claves LIVE en development.

### 🔑 Gestión de Secretos

```bash
# ✅ BIEN - Generar SESSION_SECRET seguro
openssl rand -hex 32

# ✅ BIEN - Usar variables de entorno
const secret = process.env.SESSION_SECRET;

# ❌ MAL - Hardcodear secretos
const secret = "mi-clave-secreta";

# ❌ MAL - Commitear .env
git add .env  # ¡NUNCA!
```

### 📁 Archivos de Configuración

```bash
.env.example          # ✅ Template (SI commitear)
.env                  # ❌ Valores reales (NO commitear)  
.env.local            # ❌ Override local (NO commitear)
.env.production       # ❌ Valores prod (NO commitear)
```

## Troubleshooting

### Error: Environment validation failed

```bash
❌ Environment validation failed:
Missing required environment variables in production: APP_BASE_URL, SESSION_SECRET

💡 Tips:
1. Copy .env.example to .env and fill in real values
2. Run "npm run env:check" to validate configuration
3. Check docs/ENV_VARS.md for detailed documentation
```

**Solución:**
1. `cp .env.example .env`
2. Editar `.env` con valores reales
3. `npm run env:check`

### Error: Live Stripe keys in development

```bash
🚨 ABORT: Live Stripe keys detected in development mode!
Use test keys (sk_test_...) for development
```

**Solución:**
- Cambiar `STRIPE_SECRET_KEY` a `sk_test_...`
- Cambiar `VITE_STRIPE_PUBLIC_KEY` a `pk_test_...`

### Error: Database connection failed

```bash
❌ Database connection failed: connection to server failed
```

**Solución:**
1. Verificar PostgreSQL está corriendo
2. Verificar credenciales en `DATABASE_URL`
3. Probar conexión manual: `psql $DATABASE_URL`

### Warning: Optional variables not set

```bash
⚠️  Optional environment variables not set: SENDGRID_API_KEY, ADMIN_EMAIL
Some features may not work fully.
```

**Impacto:**
- Sin `SENDGRID_API_KEY`: Emails se logean en consola
- Sin `ADMIN_EMAIL`: Solo admin hardcodeado disponible

## Scripts Útiles

```bash
# Verificar configuración
npm run env:check

# Validar solo obligatorias
NODE_ENV=production npm run env:check

# Generar SESSION_SECRET
openssl rand -hex 32

# Test conexión BD
psql $DATABASE_URL -c "SELECT 1;"

# Export schema
npm run db:schema

# Reset BD completa (solo dev)
npm run db:reset
```

El sistema de configuración está diseñado para ser robusto y prevenir errores comunes, especialmente el uso accidental de claves de producción en desarrollo.