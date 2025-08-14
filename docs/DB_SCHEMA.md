# Schema de Base de Datos - Businnovalabs

## Visión General del Modelo de Datos

Businnovalabs utiliza un modelo relacional en PostgreSQL diseñado para soportar un marketplace de productos digitales con contenido estructurado, pagos seguros y gestión granular de acceso.

## Entidades Principales

### 1. Usuarios (`users`)

Gestión completa de usuarios con autenticación y perfiles.

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  is_admin BOOLEAN DEFAULT false,
  email_verified BOOLEAN DEFAULT false,
  email_verified_at TIMESTAMP,
  stripe_customer_id TEXT,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

**Índices:**
- `UNIQUE(email)` - Un email por usuario
- `INDEX(stripe_customer_id)` - Lookup rápido de clientes Stripe
- `INDEX(email_verified)` - Filtrar usuarios verificados

**Relaciones:**
- `users.stripe_customer_id` → Stripe Customer ID
- Uno a muchos con `purchases`
- Uno a muchos con `email_verifications`
- Uno a muchos con `auth_attempts`

### 2. Productos (`products`)

Catálogo de productos microSaaS con metadata completa.

```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  short_description TEXT,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  video_url TEXT,
  tags TEXT[] DEFAULT '{}',
  technologies TEXT[] DEFAULT '{}',
  features TEXT[] DEFAULT '{}',
  metadata_json JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

**Índices:**
- `UNIQUE(slug)` - URLs amigables únicas
- `INDEX(is_active, created_at)` - Listado de productos activos
- `GIN(tags)` - Búsqueda por tags
- `GIN(technologies)` - Filtros por tecnología
- `INDEX(price)` - Ordenar por precio

**Validaciones:**
- `price > 0` - Precios positivos únicamente
- `slug` formato kebab-case
- `tags` y `technologies` arrays no nulos

### 3. Compras (`purchases`)

Registro de transacciones con trazabilidad completa.

```sql
CREATE TABLE purchases (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'EUR',
  status TEXT DEFAULT 'pending',
  payment_intent_id TEXT,
  provider TEXT DEFAULT 'stripe',
  provider_ref TEXT,
  metadata_json JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  
  CONSTRAINT unique_user_product UNIQUE(user_id, product_id)
);
```

**Estados válidos:**
- `pending` - Pago iniciado, no completado
- `completed` - Pago exitoso, acceso otorgado
- `failed` - Pago falló
- `refunded` - Compra reembolsada

**Índices:**
- `UNIQUE(user_id, product_id)` - Una compra por usuario-producto
- `INDEX(user_id, status)` - Compras del usuario por estado
- `INDEX(payment_intent_id)` - Lookup de Stripe
- `INDEX(created_at)` - Ordenar cronológicamente

### 4. Bloques de Contenido (`product_blocks`)

Sistema modular de contenido para productos.

```sql
CREATE TABLE product_blocks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  body_md TEXT,
  url TEXT,
  meta_json JSONB DEFAULT '{}',
  sort_order INTEGER DEFAULT 1,
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

**Tipos de bloque (`kind`):**
- `hero_video` - Video principal del producto
- `video` - Videos tutoriales/demostración
- `text` - Contenido de texto enriquecido
- `doc` - Documentación técnica
- `repo` - Enlaces a repositorios
- `download` - Archivos descargables
- `faq` - Preguntas frecuentes
- `requirements` - Requisitos técnicos
- `changelog` - Historial de cambios
- `quick_links` - Enlaces útiles

**Índices:**
- `INDEX(product_id, sort_order)` - Ordenar bloques por producto
- `INDEX(product_id, is_private)` - Filtrar contenido público/privado
- `INDEX(kind)` - Agrupar por tipo de contenido

**Meta JSON por tipo:**
```json
// Para kind="video"
{
  "duration_min": 15,
  "embed": true,
  "platform": "youtube"
}

// Para kind="download"
{
  "file_size_mb": 2.5,
  "file_type": "zip",
  "version": "1.0.0"
}

// Para kind="repo"
{
  "stars": 150,
  "language": "JavaScript",
  "last_commit": "2024-01-15"
}
```

### 5. Enlaces de Descarga (`download_links`)

Sistema de descargas seguras con expiración.

```sql
CREATE TABLE download_links (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  asset_id TEXT, -- Referencias product_blocks.id si es específico
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  max_uses INTEGER DEFAULT 1,
  current_uses INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now(),
  last_used_at TIMESTAMP
);
```

**Índices:**
- `UNIQUE(token)` - Tokens únicos para acceso
- `INDEX(user_id, product_id)` - Enlaces por usuario-producto
- `INDEX(expires_at)` - Limpieza de enlaces expirados
- `INDEX(asset_id)` - Enlaces específicos a assets

### 6. Verificaciones de Email (`email_verifications`)

Tokens temporales para verificación de email.

```sql
CREATE TABLE email_verifications (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT now(),
  verified_at TIMESTAMP
);
```

### 7. Intentos de Autenticación (`auth_attempts`)

Log de seguridad para auditoría.

```sql
CREATE TABLE auth_attempts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  email TEXT,
  type TEXT NOT NULL, -- login, register, email_verification_required, etc.
  success BOOLEAN,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT now()
);
```

## Relaciones y Constraints

### Integridad Referencial

```sql
-- Un usuario puede tener múltiples compras
users(id) ←→ purchases(user_id) [1:N]

-- Un producto puede ser comprado múltiples veces
products(id) ←→ purchases(product_id) [1:N]

-- Un producto puede tener múltiples bloques de contenido
products(id) ←→ product_blocks(product_id) [1:N]

-- Un usuario puede tener múltiples enlaces de descarga
users(id) ←→ download_links(user_id) [1:N]

-- Un bloque puede generar múltiples enlaces de descarga
product_blocks(id) ←→ download_links(asset_id) [1:N]
```

### Business Rules

```sql
-- Un usuario no puede comprar el mismo producto dos veces
ALTER TABLE purchases ADD CONSTRAINT unique_user_product 
  UNIQUE(user_id, product_id);

-- Los precios deben ser positivos
ALTER TABLE products ADD CONSTRAINT positive_price 
  CHECK (price > 0);

-- Los enlaces tienen límite de usos
ALTER TABLE download_links ADD CONSTRAINT valid_usage 
  CHECK (current_uses <= max_uses);

-- Los tokens de descarga no pueden estar expirados al crearlos
ALTER TABLE download_links ADD CONSTRAINT future_expiration 
  CHECK (expires_at > created_at);
```

## Consultas Típicas

### Verificar Acceso a Contenido

```sql
-- Obtener bloques de contenido accesibles por usuario
SELECT pb.*
FROM product_blocks pb
LEFT JOIN purchases p ON pb.product_id = p.product_id 
  AND p.user_id = $user_id 
  AND p.status = 'completed'
WHERE pb.product_id = $product_id
  AND (pb.is_private = false OR p.id IS NOT NULL)
ORDER BY pb.sort_order, pb.created_at;
```

### Dashboard de Admin

```sql
-- Estadísticas del dashboard
SELECT 
  (SELECT COUNT(*) FROM products WHERE is_active = true) as total_products,
  (SELECT COUNT(*) FROM purchases WHERE status = 'completed') as total_sales,
  (SELECT COALESCE(SUM(amount), 0) FROM purchases WHERE status = 'completed') as total_revenue,
  (SELECT COUNT(*) FROM users WHERE email_verified = true) as total_users;
```

### Productos con Estadísticas

```sql
-- Listado de productos con métricas
SELECT 
  p.*,
  COUNT(DISTINCT pr.id) as purchase_count,
  COALESCE(SUM(pr.amount), 0) as total_revenue,
  COUNT(DISTINCT pb.id) as content_blocks_count
FROM products p
LEFT JOIN purchases pr ON p.id = pr.product_id AND pr.status = 'completed'
LEFT JOIN product_blocks pb ON p.id = pb.product_id
WHERE p.is_active = true
GROUP BY p.id
ORDER BY purchase_count DESC, p.created_at DESC;
```

## Mantenimiento y Optimización

### Índices de Performance

```sql
-- Índice compuesto para búsquedas frecuentes
CREATE INDEX idx_products_active_created ON products(is_active, created_at DESC);

-- Índice parcial para compras completadas
CREATE INDEX idx_purchases_completed ON purchases(user_id, created_at) 
  WHERE status = 'completed';

-- Índice GIN para búsquedas de texto en bloques
CREATE INDEX idx_blocks_text_search ON product_blocks 
  USING gin(to_tsvector('spanish', title || ' ' || COALESCE(body_md, '')));
```

### Limpieza Automática

```sql
-- Eliminar tokens de verificación expirados (ejecutar diariamente)
DELETE FROM email_verifications 
WHERE expires_at < now() - INTERVAL '7 days';

-- Eliminar enlaces de descarga expirados
DELETE FROM download_links 
WHERE expires_at < now() - INTERVAL '1 day';

-- Limpiar intentos de autenticación antiguos (mantener 30 días)
DELETE FROM auth_attempts 
WHERE created_at < now() - INTERVAL '30 days';
```

### Backup y Restore

```bash
# Backup completo
pg_dump $DATABASE_URL > backup_$(date +%Y%m%d_%H%M%S).sql

# Backup solo datos (sin schema)
pg_dump --data-only $DATABASE_URL > data_backup.sql

# Backup solo schema
pg_dump --schema-only $DATABASE_URL > schema_backup.sql

# Restore
psql $DATABASE_URL < backup_file.sql
```

Este schema está optimizado para:
- ✅ Escalabilidad horizontal con indices apropiados  
- ✅ Integridad de datos con constraints robustos
- ✅ Flexibilidad de contenido con JSONB metadata
- ✅ Seguridad con tokens temporales y auditoría
- ✅ Performance con indices estratégicos