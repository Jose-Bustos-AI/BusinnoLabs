# Migraciones de Base de Datos - Businnovalabs

## Visión General

Businnovalabs utiliza **Drizzle ORM** para gestionar el schema y migraciones de la base de datos PostgreSQL. Este documento explica cómo funcionan las migraciones, rollbacks y mantenimiento de la base de datos.

## Sistema de Migraciones

### Drizzle Kit Configuration

La configuración se encuentra en `drizzle.config.ts`:

```typescript
export default {
  schema: "./shared/schema.ts",
  out: "./migrations",
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

### Estructura de Archivos

```
/migrations/              # Migraciones generadas automáticamente
  ├─ 0000_initial.sql    # Migración inicial
  ├─ 0001_add_blocks.sql # Añadir bloques de contenido
  ├─ 0002_stripe_refs.sql # Referencias de Stripe
  └─ meta/               # Metadata de Drizzle
/docs/sql/
  ├─ schema.sql          # Schema completo y actualizado
  ├─ seed.sql            # Datos de ejemplo
  └─ diagrams.mmd        # Diagrama del modelo
```

## Comandos de Migración

### Generar Migraciones

Cuando modificas el schema en `shared/schema.ts`:

```bash
# Generar nueva migración basada en cambios
npm run db:generate

# Ejemplo de output:
# Generated migration: 0003_add_user_preferences.sql
```

### Aplicar Migraciones

```bash
# Aplicar migraciones pendientes
npm run db:migrate

# Push schema directamente (para desarrollo)
npm run db:push

# Ver estado de migraciones
drizzle-kit push --dry-run
```

### Diferencias entre Comandos

| Comando | Uso | Cuándo Usar |
|---------|-----|-------------|
| `db:generate` | Generar archivos .sql | Después de cambiar schema |
| `db:migrate` | Aplicar migraciones generadas | Producción, CI/CD |
| `db:push` | Push directo sin migraciones | Desarrollo rápido |

## Flujo de Trabajo

### 1. Desarrollo Local

```bash
# Modificar schema en shared/schema.ts
nano shared/schema.ts

# Push directo para desarrollo rápido
npm run db:push

# Opcional: generar migración formal
npm run db:generate
```

### 2. Pre-Producción 

```bash
# Generar migración formal
npm run db:generate

# Revisar archivo generado
cat migrations/000X_description.sql

# Test en staging
npm run db:migrate
```

### 3. Producción

```bash
# Solo migraciones formales en producción
npm run db:migrate

# Nunca usar db:push en producción
```

## Ejemplos de Migraciones

### Migración Inicial (0000_initial.sql)

```sql
CREATE TABLE IF NOT EXISTS "users" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"name" text,
	"is_admin" boolean DEFAULT false,
	"email_verified" boolean DEFAULT false,
	"email_verified_at" timestamp,
	"stripe_customer_id" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
```

### Añadir Nueva Columna

```sql
-- 0004_add_user_avatar.sql
ALTER TABLE "users" ADD COLUMN "avatar_url" text;
ALTER TABLE "users" ADD COLUMN "bio" text;
```

### Crear Nueva Tabla

```sql
-- 0005_add_reviews.sql
CREATE TABLE IF NOT EXISTS "reviews" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"user_id" text NOT NULL,
	"product_id" text NOT NULL,
	"rating" integer NOT NULL,
	"comment" text,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "reviews_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE cascade,
	CONSTRAINT "reviews_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE cascade
);
```

### Migración Compleja con Datos

```sql
-- 0006_restructure_content_blocks.sql
BEGIN;

-- Crear tabla temporal
CREATE TABLE product_blocks_new (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('hero_video', 'video', 'text', 'doc')),
  title text NOT NULL,
  -- ... más campos
);

-- Migrar datos existentes
INSERT INTO product_blocks_new (id, product_id, kind, title, body_md)
SELECT id, product_id, 
       CASE 
         WHEN type = 'main_video' THEN 'hero_video'
         WHEN type = 'tutorial' THEN 'video'
         ELSE 'text'
       END,
       title, content
FROM product_blocks_old;

-- Renombrar tablas
DROP TABLE product_blocks_old;
ALTER TABLE product_blocks_new RENAME TO product_blocks;

COMMIT;
```

## Rollbacks y Recuperación

### Rollback Manual

Drizzle no incluye rollbacks automáticos, pero puedes crearlos manualmente:

```sql
-- rollback_0006.sql
BEGIN;

-- Revertir cambios de 0006_restructure_content_blocks.sql
ALTER TABLE product_blocks RENAME TO product_blocks_new;

CREATE TABLE product_blocks (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id text NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type text NOT NULL, -- Campo antiguo
  title text NOT NULL,
  content text
);

-- Migrar datos de vuelta
INSERT INTO product_blocks (id, product_id, type, title, content)
SELECT id, product_id, 
       CASE 
         WHEN kind = 'hero_video' THEN 'main_video'
         WHEN kind = 'video' THEN 'tutorial'
         ELSE 'text'
       END,
       title, body_md
FROM product_blocks_new;

DROP TABLE product_blocks_new;

COMMIT;
```

### Backup Pre-Migración

```bash
# Siempre hacer backup antes de migraciones importantes
pg_dump $DATABASE_URL > backup_pre_migration_$(date +%Y%m%d_%H%M%S).sql

# Aplicar migración
npm run db:migrate

# Si algo falla, restaurar
psql $DATABASE_URL < backup_pre_migration_20250112_143000.sql
```

## Estrategias de Migración Segura

### 1. Migraciones Backward-Compatible

```sql
-- ✅ BUENO: Añadir columna opcional
ALTER TABLE products ADD COLUMN category text;

-- ❌ MALO: Eliminar columna directamente
-- ALTER TABLE products DROP COLUMN old_field;

-- ✅ BUENO: Deprecar gradualmente
-- Step 1: Añadir nueva columna
ALTER TABLE products ADD COLUMN new_field text;
-- Step 2: Migrar datos (en aplicación)
-- Step 3: Eliminar columna antigua (en migración posterior)
```

### 2. Migraciones con Validación

```sql
-- Validar datos antes de cambios estructurales
DO $$
BEGIN
    IF (SELECT COUNT(*) FROM products WHERE price <= 0) > 0 THEN
        RAISE EXCEPTION 'Found invalid prices, migration aborted';
    END IF;
END $$;

-- Continuar con migración
ALTER TABLE products ADD CONSTRAINT positive_price CHECK (price > 0);
```

### 3. Migraciones Graduales

```sql
-- Para tablas grandes, migrar por lotes
DO $$
DECLARE
    batch_size INTEGER := 1000;
    processed INTEGER := 0;
    total INTEGER;
BEGIN
    SELECT COUNT(*) INTO total FROM large_table WHERE needs_migration = true;
    
    WHILE processed < total LOOP
        UPDATE large_table 
        SET new_field = compute_new_value(old_field)
        WHERE needs_migration = true
        LIMIT batch_size;
        
        processed := processed + batch_size;
        RAISE NOTICE 'Processed %/% records', processed, total;
        
        -- Commit parcial para evitar locks largos
        COMMIT;
    END LOOP;
END $$;
```

## Troubleshooting

### Error: Schema Drift

```bash
# Error: Database schema differs from migration files
# Solución: Generar migración de sincronización

drizzle-kit generate --name sync_schema
```

### Error: Migration Lock

```sql
-- Si una migración falla y deja locks
SELECT * FROM pg_locks WHERE locktype = 'relation';

-- Terminar conexiones bloqueantes
SELECT pg_terminate_backend(pid) 
FROM pg_stat_activity 
WHERE datname = 'businnovalabs' 
  AND state = 'idle in transaction';
```

### Error: Constraint Violation

```sql
-- Identificar registros problemáticos antes de migración
SELECT * FROM products WHERE price <= 0;

-- Limpiar datos antes de aplicar constraint
UPDATE products SET price = 0.01 WHERE price <= 0;

-- Luego aplicar constraint
ALTER TABLE products ADD CONSTRAINT positive_price CHECK (price > 0);
```

## Mejores Prácticas

### 1. Naming Convention

```bash
# Formato: NNNN_verb_description.sql
0001_create_users_table.sql
0002_add_stripe_integration.sql  
0003_rename_content_to_blocks.sql
0004_drop_deprecated_fields.sql
```

### 2. Testing de Migraciones

```bash
# Siempre probar migraciones en:
# 1. Base de datos vacía
npm run db:reset
npm run db:migrate

# 2. Base de datos con datos de prueba  
npm run db:seed
npm run db:migrate

# 3. Base de datos de staging (copia de producción)
```

### 3. Documentación

Cada migración compleja debe incluir comentarios:

```sql
-- Migration: Add product content blocks system
-- Date: 2025-01-12
-- Author: Dev Team
-- Purpose: Replace simple content field with modular block system
-- Breaking: No - backward compatible
-- Rollback: Available in rollback_0006.sql

BEGIN;
-- Migration steps...
COMMIT;
```

### 4. Monitoring de Performance

```sql
-- Monitor tiempo de migración en producción
\timing on

-- Para migraciones grandes, usar EXPLAIN
EXPLAIN (ANALYZE, BUFFERS) 
UPDATE large_table SET new_field = compute_value(old_field);
```

## Automatización CI/CD

### GitHub Actions

```yaml
# En .github/workflows/ci.yml
- name: Test migrations
  run: |
    # Test en BD limpia
    npm run db:migrate
    
    # Test con datos de prueba
    npm run db:seed
    
    # Verificar integridad
    npm run db:check
```

### Deployment Scripts

```bash
# deploy.sh
echo "🗄️  Running database migrations..."
npm run db:migrate

echo "✅ Checking schema integrity..."
npm run db:validate || {
    echo "❌ Schema validation failed!"
    exit 1
}
```

Las migraciones son críticas para mantener la integridad de datos en producción. Siempre prioriza la seguridad sobre la velocidad en cambios de schema.