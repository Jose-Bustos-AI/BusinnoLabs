-- Businnovalabs Database Schema
-- PostgreSQL 14+
-- Creado: 2025-01-12
-- Última actualización: 2025-01-12

-- Eliminar tablas existentes (solo para desarrollo)
-- DROP TABLE IF EXISTS auth_attempts CASCADE;
-- DROP TABLE IF EXISTS email_verifications CASCADE;
-- DROP TABLE IF EXISTS download_links CASCADE;
-- DROP TABLE IF EXISTS product_blocks CASCADE;
-- DROP TABLE IF EXISTS purchases CASCADE;
-- DROP TABLE IF EXISTS products CASCADE;
-- DROP TABLE IF EXISTS users CASCADE;

-- Extension para UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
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

-- Índices para usuarios
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON users(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified);
CREATE INDEX IF NOT EXISTS idx_users_admin ON users(is_admin) WHERE is_admin = true;

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  short_description TEXT,
  description TEXT,
  price DECIMAL(10,2) NOT NULL CHECK (price > 0),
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

-- Índices para productos
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_active_created ON products(is_active, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_tags ON products USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_products_technologies ON products USING GIN(technologies);

-- Tabla de compras
CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'EUR',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_intent_id TEXT,
  provider TEXT DEFAULT 'stripe',
  provider_ref TEXT,
  metadata_json JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  
  CONSTRAINT unique_user_product UNIQUE(user_id, product_id)
);

-- Índices para compras
CREATE INDEX IF NOT EXISTS idx_purchases_user_status ON purchases(user_id, status);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product_id);
CREATE INDEX IF NOT EXISTS idx_purchases_payment_intent ON purchases(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_purchases_created ON purchases(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchases_completed ON purchases(user_id, created_at) WHERE status = 'completed';

-- Tabla de bloques de contenido
CREATE TABLE IF NOT EXISTS product_blocks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('hero_video', 'video', 'text', 'doc', 'repo', 'download', 'faq', 'requirements', 'changelog', 'quick_links')),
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

-- Índices para bloques de contenido
CREATE INDEX IF NOT EXISTS idx_blocks_product_order ON product_blocks(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_blocks_product_private ON product_blocks(product_id, is_private);
CREATE INDEX IF NOT EXISTS idx_blocks_kind ON product_blocks(kind);
CREATE INDEX IF NOT EXISTS idx_blocks_text_search ON product_blocks USING gin(to_tsvector('spanish', title || ' ' || COALESCE(body_md, '')));

-- Tabla de enlaces de descarga
CREATE TABLE IF NOT EXISTS download_links (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  asset_id TEXT REFERENCES product_blocks(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL CHECK (expires_at > created_at),
  max_uses INTEGER DEFAULT 1 CHECK (max_uses > 0),
  current_uses INTEGER DEFAULT 0 CHECK (current_uses >= 0 AND current_uses <= max_uses),
  created_at TIMESTAMP DEFAULT now(),
  last_used_at TIMESTAMP
);

-- Índices para enlaces de descarga
CREATE UNIQUE INDEX IF NOT EXISTS idx_download_token ON download_links(token);
CREATE INDEX IF NOT EXISTS idx_download_user_product ON download_links(user_id, product_id);
CREATE INDEX IF NOT EXISTS idx_download_expires ON download_links(expires_at);
CREATE INDEX IF NOT EXISTS idx_download_asset ON download_links(asset_id);

-- Tabla de verificaciones de email
CREATE TABLE IF NOT EXISTS email_verifications (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMP NOT NULL CHECK (expires_at > created_at),
  created_at TIMESTAMP DEFAULT now(),
  verified_at TIMESTAMP
);

-- Índices para verificaciones de email
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_verification_token ON email_verifications(token);
CREATE INDEX IF NOT EXISTS idx_email_verification_user ON email_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_email_verification_expires ON email_verifications(expires_at);

-- Tabla de intentos de autenticación (auditoría)
CREATE TABLE IF NOT EXISTS auth_attempts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  email TEXT,
  type TEXT NOT NULL CHECK (type IN ('login', 'register', 'logout', 'email_verification_required', 'email_verification_success', 'password_reset', 'failed_login')),
  success BOOLEAN DEFAULT false,
  ip_address TEXT,
  user_agent TEXT,
  metadata_json JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT now()
);

-- Índices para intentos de autenticación
CREATE INDEX IF NOT EXISTS idx_auth_attempts_user ON auth_attempts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_email ON auth_attempts(email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_type ON auth_attempts(type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_created ON auth_attempts(created_at DESC);

-- Triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Aplicar triggers a tablas con updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchases_updated_at BEFORE UPDATE ON purchases 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_blocks_updated_at BEFORE UPDATE ON product_blocks 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Vistas útiles
CREATE OR REPLACE VIEW product_stats AS
SELECT 
  p.*,
  COUNT(DISTINCT pr.id) FILTER (WHERE pr.status = 'completed') as purchase_count,
  COALESCE(SUM(pr.amount) FILTER (WHERE pr.status = 'completed'), 0) as total_revenue,
  COUNT(DISTINCT pb.id) as content_blocks_count,
  COUNT(DISTINCT pb.id) FILTER (WHERE pb.is_private = false) as public_blocks_count,
  COUNT(DISTINCT pb.id) FILTER (WHERE pb.is_private = true) as private_blocks_count
FROM products p
LEFT JOIN purchases pr ON p.id = pr.product_id
LEFT JOIN product_blocks pb ON p.id = pb.product_id
GROUP BY p.id, p.title, p.slug, p.short_description, p.description, p.price, p.image_url, p.video_url, p.tags, p.technologies, p.features, p.metadata_json, p.is_active, p.created_at, p.updated_at;

-- Vista para dashboard de admin
CREATE OR REPLACE VIEW admin_dashboard_stats AS
SELECT 
  (SELECT COUNT(*) FROM products WHERE is_active = true) as total_products,
  (SELECT COUNT(*) FROM purchases WHERE status = 'completed') as total_sales,
  (SELECT COALESCE(SUM(amount), 0) FROM purchases WHERE status = 'completed') as total_revenue,
  (SELECT COUNT(*) FROM users WHERE email_verified = true) as verified_users,
  (SELECT COUNT(*) FROM users) as total_users,
  (SELECT COUNT(*) FROM product_blocks WHERE is_private = false) as public_content_blocks,
  (SELECT COUNT(*) FROM product_blocks WHERE is_private = true) as private_content_blocks;

-- Función para verificar si usuario compró producto
CREATE OR REPLACE FUNCTION user_has_purchased(p_user_id TEXT, p_product_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM purchases 
    WHERE user_id = p_user_id 
      AND product_id = p_product_id 
      AND status = 'completed'
  );
END;
$$ LANGUAGE plpgsql;

-- Función para generar token de descarga
CREATE OR REPLACE FUNCTION generate_download_token(p_user_id TEXT, p_product_id TEXT, p_asset_id TEXT DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
  token_val TEXT;
BEGIN
  -- Verificar que el usuario compró el producto
  IF NOT user_has_purchased(p_user_id, p_product_id) THEN
    RAISE EXCEPTION 'User has not purchased this product';
  END IF;
  
  -- Generar token único
  token_val := encode(gen_random_bytes(32), 'hex');
  
  -- Insertar link de descarga (expira en 24 horas)
  INSERT INTO download_links (user_id, product_id, asset_id, token, expires_at)
  VALUES (p_user_id, p_product_id, p_asset_id, token_val, now() + INTERVAL '24 hours');
  
  RETURN token_val;
END;
$$ LANGUAGE plpgsql;

-- Comentarios para documentación
COMMENT ON TABLE users IS 'Usuarios registrados del sistema con autenticación y perfiles';
COMMENT ON TABLE products IS 'Catálogo de productos microSaaS disponibles para venta';
COMMENT ON TABLE purchases IS 'Registro de transacciones y compras realizadas';
COMMENT ON TABLE product_blocks IS 'Bloques de contenido modulares para cada producto';
COMMENT ON TABLE download_links IS 'Enlaces temporales y seguros para descargas';
COMMENT ON TABLE email_verifications IS 'Tokens de verificación de email';
COMMENT ON TABLE auth_attempts IS 'Log de seguridad para auditoría de autenticación';

COMMENT ON COLUMN users.stripe_customer_id IS 'ID del cliente en Stripe para pagos';
COMMENT ON COLUMN products.slug IS 'URL amigable única para SEO';
COMMENT ON COLUMN products.metadata_json IS 'Metadata extensible del producto en JSON';
COMMENT ON COLUMN purchases.provider_ref IS 'Referencia externa del proveedor de pagos';
COMMENT ON COLUMN product_blocks.kind IS 'Tipo de contenido: video, text, doc, repo, download, etc';
COMMENT ON COLUMN product_blocks.meta_json IS 'Metadata específica por tipo de bloque';
COMMENT ON COLUMN download_links.max_uses IS 'Número máximo de descargas permitidas';

-- Configuración de permisos (ajustar según necesidades)
-- GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
-- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO app_user;

-- Finalizado
SELECT 'Schema created successfully! Tables, indexes, triggers and views are ready.' as status;