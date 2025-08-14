-- Script SQL para configurar las tablas de Businnovalabs en Supabase
-- Ejecuta este script en el SQL Editor de Supabase

-- Tabla de usuarios
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    stripe_customer_id TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Tabla de productos
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    short_description TEXT NOT NULL,
    video_url TEXT,
    image_url TEXT,
    price DECIMAL(10,2) NOT NULL,
    tags JSONB,
    technologies JSONB,
    features JSONB,
    is_active BOOLEAN DEFAULT true NOT NULL,
    rating DECIMAL(3,2) DEFAULT 0,
    review_count INTEGER DEFAULT 0 NOT NULL,
    sales_count INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Tabla de compras
CREATE TABLE IF NOT EXISTS purchases (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id VARCHAR NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    stripe_payment_intent_id TEXT,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Tabla de recursos del producto (videos, documentación, código)
CREATE TABLE IF NOT EXISTS product_assets (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id VARCHAR NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('video', 'documentation', 'code', 'template')),
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    "order" INTEGER DEFAULT 0 NOT NULL,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Tabla de reseñas
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id VARCHAR NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, product_id) -- Un usuario solo puede hacer una reseña por producto
);

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_purchases_user ON purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_assets_product ON product_assets(product_id);

-- Insertar productos de ejemplo
INSERT INTO products (id, slug, title, description, short_description, video_url, image_url, price, tags, technologies, features, is_active, rating, review_count, sales_count)
VALUES 
    ('1', 'ai-chatbot-saas', 'AI Chatbot SaaS', 
     'Plataforma completa de chatbots con IA que incluye integración con OpenAI, sistema de suscripciones, dashboard de administración y API REST. Perfecto para empresas que quieren implementar chatbots inteligentes en sus sitios web.', 
     'Chatbot SaaS completo con IA, suscripciones y dashboard administrativo',
     'https://www.youtube.com/embed/dQw4w9WgXcQ',
     'https://images.unsplash.com/photo-1531297484001-80022131f5a1?w=800',
     299.99,
     '["AI", "Chatbot", "SaaS", "OpenAI"]'::jsonb,
     '["React", "Node.js", "OpenAI API", "Stripe", "PostgreSQL"]'::jsonb,
     '["Integración OpenAI GPT", "Sistema de suscripciones", "Dashboard admin", "API REST", "Widgets embebibles"]'::jsonb,
     true, 4.8, 23, 156),
     
    ('2', 'task-manager-pro', 'Task Manager Pro', 
     'Sistema de gestión de tareas y proyectos con funcionalidades avanzadas como colaboración en tiempo real, reportes automatizados, integración con calendarios y notificaciones push. Incluye apps móviles nativas.',
     'Gestión de proyectos profesional con colaboración en tiempo real',
     'https://www.youtube.com/embed/dQw4w9WgXcQ',
     'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=800',
     199.99,
     '["Productividad", "Proyectos", "Colaboración"]'::jsonb,
     '["React", "Node.js", "Socket.io", "React Native", "MongoDB"]'::jsonb,
     '["Colaboración tiempo real", "Apps móviles", "Reportes avanzados", "Integración calendario", "Notificaciones push"]'::jsonb,
     true, 4.6, 18, 89),
     
    ('3', 'ecommerce-builder', 'E-commerce Builder', 
     'Constructor de tiendas online drag & drop con integración completa de pagos, gestión de inventario, SEO automático, y panel de análisis. Incluye temas responsive y sistema de plugins.',
     'Constructor de tiendas online con drag & drop y pagos integrados',
     'https://www.youtube.com/embed/dQw4w9WgXcQ',
     'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800',
     399.99,
     '["E-commerce", "Drag & Drop", "Pagos", "SEO"]'::jsonb,
     '["Vue.js", "Laravel", "Stripe", "PayPal", "MySQL"]'::jsonb,
     '["Constructor visual", "Multi-pasarela pagos", "SEO automático", "Gestión inventario", "Analytics avanzado"]'::jsonb,
     true, 4.9, 31, 203)
ON CONFLICT (id) DO NOTHING;

-- Insertar recursos para los productos
INSERT INTO product_assets (product_id, type, title, url, "order")
VALUES 
    -- Recursos para AI Chatbot SaaS
    ('1', 'video', 'Instalación y Configuración', 'https://example.com/chatbot-install.mp4', 1),
    ('1', 'video', 'Personalización del Chatbot', 'https://example.com/chatbot-customize.mp4', 2),
    ('1', 'documentation', 'Manual de Usuario Completo', 'https://example.com/chatbot-manual.pdf', 3),
    ('1', 'code', 'Código Fuente Frontend', 'https://github.com/ejemplo/chatbot-frontend.zip', 4),
    ('1', 'code', 'Código Fuente Backend', 'https://github.com/ejemplo/chatbot-backend.zip', 5),
    ('1', 'template', 'Plantillas de Respuestas', 'https://example.com/chatbot-templates.zip', 6),
    
    -- Recursos para Task Manager Pro  
    ('2', 'video', 'Setup del Sistema', 'https://example.com/taskman-setup.mp4', 1),
    ('2', 'video', 'Configuración de Colaboración', 'https://example.com/taskman-collab.mp4', 2),
    ('2', 'documentation', 'Guía de Administración', 'https://example.com/taskman-admin.pdf', 3),
    ('2', 'code', 'Aplicación Web Completa', 'https://github.com/ejemplo/taskman-web.zip', 4),
    ('2', 'code', 'Apps Móviles (iOS/Android)', 'https://github.com/ejemplo/taskman-mobile.zip', 5),
    
    -- Recursos para E-commerce Builder
    ('3', 'video', 'Instalación del Builder', 'https://example.com/ecom-install.mp4', 1),
    ('3', 'video', 'Creación de Tienda Demo', 'https://example.com/ecom-demo.mp4', 2),
    ('3', 'video', 'Configuración de Pagos', 'https://example.com/ecom-payments.mp4', 3),
    ('3', 'documentation', 'Manual del Desarrollador', 'https://example.com/ecom-dev-manual.pdf', 4),
    ('3', 'code', 'Constructor Drag & Drop', 'https://github.com/ejemplo/ecom-builder.zip', 5),
    ('3', 'template', 'Temas y Plantillas', 'https://example.com/ecom-themes.zip', 6)
ON CONFLICT (id) DO NOTHING;

-- Mensaje de confirmación
SELECT 'Tablas creadas exitosamente en Supabase. La aplicación ahora puede conectarse y persistir datos.' as mensaje;