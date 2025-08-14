-- Businnovalabs Sample Data
-- PostgreSQL seed data for development and testing
-- Ejecutar después de aplicar schema.sql

-- Limpiar datos existentes (solo desarrollo)
TRUNCATE TABLE auth_attempts, email_verifications, download_links, product_blocks, purchases, products, users CASCADE;

-- Insertar usuarios de ejemplo
INSERT INTO users (id, email, password_hash, name, is_admin, email_verified, email_verified_at, created_at) VALUES
  ('admin-user-id', 'admin@businnovalabs.com', '$2a$10$KaJvH1v3bF9k9F2R4V3h.OYxNzHdGfh1k2l3m4n5o6p7q8r9s0t1', 'Admin Businnovalabs', true, true, now(), now()),
  ('test-user-id', 'test@example.com', '$2a$10$KaJvH1v3bF9k9F2R4V3h.OYxNzHdGfh1k2l3m4n5o6p7q8r9s0t1', 'Usuario Test', false, true, now(), now()),
  ('buyer-user-id', 'comprador@example.com', '$2a$10$KaJvH1v3bF9k9F2R4V3h.OYxNzHdGfh1k2l3m4n5o6p7q8r9s0t1', 'Juan Comprador', false, true, now(), now());

-- Insertar productos de ejemplo
INSERT INTO products (id, title, slug, short_description, description, price, image_url, video_url, tags, technologies, features, is_active, created_at) VALUES
  (
    'task-manager-pro-id',
    'Task Manager Pro',
    'task-manager-pro',
    'Gestor de tareas y proyectos con colaboración en equipo, timetracking y reportes.',
    'Sistema completo de gestión de tareas y proyectos diseñado para equipos modernos. Incluye asignación de tareas, seguimiento de tiempo, reportes de productividad y más. Perfectamente integrado con herramientas populares como Slack, GitHub y Google Calendar.',
    149.00,
    'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=800&h=600&fit=crop',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    ARRAY['productivity', 'management', 'teams'],
    ARRAY['React', 'Node.js', 'PostgreSQL', 'Redis'],
    ARRAY['Time tracking', 'Team collaboration', 'Reports', 'API integrations'],
    true,
    now()
  ),
  (
    'analytics-dashboard-id', 
    'Analytics Dashboard',
    'analytics-dashboard',
    'Dashboard completo de analytics con métricas en tiempo real y visualizaciones avanzadas.',
    'Plataforma de analytics empresarial que proporciona insights profundos sobre tu negocio. Incluye métricas en tiempo real, visualizaciones interactivas, alertas automatizadas y reportes personalizables. Perfecta para equipos de marketing, ventas y producto.',
    199.00,
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=600&fit=crop',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    ARRAY['analytics', 'dashboard', 'metrics'],
    ARRAY['Vue.js', 'Python', 'ClickHouse', 'Docker'],
    ARRAY['Real-time metrics', 'Custom reports', 'Alerts', 'Multi-tenant'],
    true,
    now()
  ),
  (
    'ecommerce-starter-id',
    'E-commerce Starter Kit',
    'ecommerce-starter-kit',
    'Kit completo para crear tiendas online con pagos, inventario y panel de admin.',
    'Solución completa de e-commerce lista para usar. Incluye catálogo de productos, carrito de compras, integración con Stripe, gestión de inventario, sistema de órdenes y panel administrativo completo. Diseño responsive y optimizado para SEO.',
    299.00,
    'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=600&fit=crop',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    ARRAY['ecommerce', 'online-store', 'payments'],
    ARRAY['Next.js', 'Stripe', 'MongoDB', 'Tailwind'],
    ARRAY['Product catalog', 'Shopping cart', 'Payment processing', 'Admin panel'],
    true,
    now()
  );

-- Insertar compras de ejemplo
INSERT INTO purchases (id, user_id, product_id, amount, status, payment_intent_id, provider, provider_ref, created_at) VALUES
  ('purchase-1', 'buyer-user-id', 'task-manager-pro-id', 149.00, 'completed', 'pi_test_1234567890', 'stripe', 'cs_test_a1b2c3d4e5f6', now() - INTERVAL '2 days'),
  ('purchase-2', 'buyer-user-id', 'analytics-dashboard-id', 199.00, 'completed', 'pi_test_0987654321', 'stripe', 'cs_test_f6e5d4c3b2a1', now() - INTERVAL '1 day'),
  ('purchase-3', 'test-user-id', 'task-manager-pro-id', 149.00, 'completed', 'pi_test_1122334455', 'stripe', 'cs_test_z9y8x7w6v5u4', now() - INTERVAL '5 hours');

-- Insertar bloques de contenido para Task Manager Pro
INSERT INTO product_blocks (id, product_id, kind, title, subtitle, body_md, url, meta_json, sort_order, is_private) VALUES
  -- Contenido público
  (
    'task-hero-video',
    'task-manager-pro-id',
    'hero_video',
    '🚀 Demostración de Task Manager Pro',
    'Ve cómo funciona en menos de 3 minutos',
    'Video demostrativo que muestra las principales funcionalidades del sistema de gestión de tareas.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 3, "embed": true, "platform": "youtube"}',
    1,
    false
  ),
  (
    'task-requirements',
    'task-manager-pro-id',
    'requirements',
    '📋 Requisitos del Sistema',
    'Lo que necesitas para ejecutar Task Manager Pro',
    '## Requisitos Mínimos\n\n- Node.js 18+\n- PostgreSQL 14+\n- Redis 6+ (opcional)\n- 2GB RAM\n- 10GB espacio en disco\n\n## Requisitos Recomendados\n\n- Node.js 20+\n- PostgreSQL 15+\n- Redis 7+\n- 4GB RAM\n- 20GB espacio en disco\n- SSL certificado',
    null,
    '{}',
    2,
    false
  ),
  (
    'task-features',
    'task-manager-pro-id',
    'text',
    '✨ Características Principales',
    'Todo lo que incluye Task Manager Pro',
    '## Gestión de Tareas\n\n- **Asignación automática** de tareas por prioridad\n- **Seguimiento de tiempo** integrado\n- **Estados personalizables** (Todo, En progreso, Completado)\n- **Etiquetas y categorías** ilimitadas\n\n## Colaboración en Equipo\n\n- **Comentarios en tiempo real**\n- **Notificaciones push**\n- **Integración con Slack**\n- **Permisos granulares**\n\n## Reportes y Analytics\n\n- **Dashboards interactivos**\n- **Métricas de productividad**\n- **Exportación a PDF/Excel**\n- **Reportes automatizados**',
    null,
    '{}',
    3,
    false
  ),
  
  -- Contenido privado (solo compradores)
  (
    'task-install-video',
    'task-manager-pro-id',
    'video',
    '🔧 Tutorial de Instalación Completa',
    'Instalación paso a paso en 15 minutos',
    'Video tutorial completo que te guía a través del proceso de instalación, configuración inicial y primeros pasos con Task Manager Pro.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 15, "embed": true, "platform": "youtube"}',
    4,
    true
  ),
  (
    'task-config-video',
    'task-manager-pro-id',
    'video',
    '⚙️ Configuración Avanzada',
    'Personalización y configuración de equipos',
    'Aprende a configurar permisos de usuario, personalizar workflows, integrar con herramientas externas y optimizar el rendimiento.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 12, "embed": true, "platform": "youtube"}',
    5,
    true
  ),
  (
    'task-api-video',
    'task-manager-pro-id',
    'video',
    '🔌 Integración con API',
    'Conecta con tus herramientas favoritas',
    'Tutorial sobre cómo usar la API REST, crear integraciones personalizadas y conectar con Slack, GitHub, Trello y más.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 18, "embed": true, "platform": "youtube"}',
    6,
    true
  ),
  (
    'task-documentation',
    'task-manager-pro-id',
    'doc',
    '📚 Documentación Técnica Completa',
    'Guía completa de desarrollador',
    '# Documentación Task Manager Pro\n\n## Arquitectura\n\nTask Manager Pro está construido con una arquitectura moderna y escalable:\n\n- **Frontend**: React 18 + TypeScript\n- **Backend**: Node.js + Express\n- **Base de Datos**: PostgreSQL con índices optimizados\n- **Cache**: Redis para sesiones y cache\n- **WebSockets**: Para actualizaciones en tiempo real\n\n## Instalación\n\n```bash\n# Clonar repositorio\ngit clone https://github.com/taskmanager/pro.git\ncd task-manager-pro\n\n# Instalar dependencias\nnpm install\n\n# Configurar variables de entorno\ncp .env.example .env\n\n# Ejecutar migraciones\nnpm run migrate\n\n# Iniciar aplicación\nnpm run dev\n```\n\n## Configuración\n\n### Variables de Entorno\n\n```env\nDATABASE_URL=postgres://user:pass@localhost:5432/taskmanager\nREDIS_URL=redis://localhost:6379\nJWT_SECRET=tu-clave-secreta\nSLACK_WEBHOOK_URL=https://hooks.slack.com/...\n```\n\n### Base de Datos\n\nEl sistema utiliza PostgreSQL con las siguientes tablas principales:\n\n- `users` - Gestión de usuarios\n- `projects` - Proyectos y equipos\n- `tasks` - Tareas individuales\n- `time_entries` - Registro de tiempo\n- `comments` - Comentarios y colaboración\n\n## API Reference\n\n### Autenticación\n\nTodas las rutas requieren autenticación JWT:\n\n```javascript\nheaders: {\n  \"Authorization\": \"Bearer tu-jwt-token\"\n}\n```\n\n### Endpoints Principales\n\n#### Tareas\n\n```http\nGET /api/tasks\nPOST /api/tasks\nPUT /api/tasks/:id\nDELETE /api/tasks/:id\n```\n\n#### Proyectos\n\n```http\nGET /api/projects\nPOST /api/projects\nPUT /api/projects/:id\n```\n\n## Personalización\n\n### Temas\n\nPuedes personalizar la apariencia modificando:\n\n```css\n/* src/styles/theme.css */\n:root {\n  --primary-color: #3b82f6;\n  --secondary-color: #64748b;\n  --accent-color: #10b981;\n}\n```\n\n### Workflows\n\nLos workflows se configuran en `config/workflows.js`:\n\n```javascript\nmodule.exports = {\n  default: [\"todo\", \"in-progress\", \"review\", \"done\"],\n  development: [\"backlog\", \"todo\", \"in-progress\", \"testing\", \"deployed\"]\n};\n```',
    null,
    '{}',
    7,
    true
  ),
  (
    'task-repository',
    'task-manager-pro-id',
    'repo',
    '📁 Repositorio de Código Fuente',
    'Acceso completo al código fuente',
    'Repositorio privado con el código fuente completo de Task Manager Pro, incluyendo frontend, backend, migraciones de base de datos y scripts de deployment.',
    'https://github.com/taskmanager/pro',
    '{"stars": 247, "language": "TypeScript", "last_commit": "2024-01-12", "private": true}',
    8,
    true
  ),
  (
    'task-download',
    'task-manager-pro-id',
    'download',
    '📦 Descarga Completa del Proyecto',
    'ZIP con código fuente, documentación y extras',
    'Archivo ZIP que incluye:\n\n- Código fuente completo\n- Base de datos de ejemplo\n- Documentación en PDF\n- Videos tutoriales offline\n- Plantillas de configuración\n- Scripts de deployment\n- Licencia comercial',
    '/attached_assets/task-manager-pro-complete.zip',
    '{"file_size_mb": 45.2, "file_type": "zip", "version": "2.1.0", "includes": ["source", "docs", "videos", "templates"]}',
    9,
    true
  );

-- Insertar bloques de contenido para Analytics Dashboard
INSERT INTO product_blocks (id, product_id, kind, title, subtitle, body_md, url, meta_json, sort_order, is_private) VALUES
  -- Contenido público
  (
    'analytics-hero-video',
    'analytics-dashboard-id',
    'hero_video',
    '📊 Analytics Dashboard en Acción',
    'Ve métricas en tiempo real',
    'Demostración completa del dashboard de analytics mostrando métricas en tiempo real, reportes interactivos y alertas automatizadas.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 4, "embed": true, "platform": "youtube"}',
    1,
    false
  ),
  (
    'analytics-features',
    'analytics-dashboard-id',
    'text',
    '🎯 Características del Dashboard',
    'Visualización de datos empresariales',
    '## Métricas en Tiempo Real\n\n- **Visitantes activos** en tu sitio web\n- **Conversiones** y eventos personalizados\n- **Performance** de campañas de marketing\n- **KPIs empresariales** configurables\n\n## Visualizaciones Avanzadas\n\n- **Gráficos interactivos** con Chart.js\n- **Mapas de calor** de comportamiento\n- **Funnels de conversión**\n- **Cohort analysis**\n\n## Alertas Inteligentes\n\n- **Notificaciones automáticas** por email/Slack\n- **Umbrales configurables**\n- **Anomaly detection** con ML',
    null,
    '{}',
    2,
    false
  ),
  
  -- Contenido privado
  (
    'analytics-setup-video',
    'analytics-dashboard-id',
    'video',
    '🚀 Configuración Inicial',
    'Setup completo en 20 minutos',
    'Video guía para la configuración inicial del dashboard de analytics, incluyendo conexión a fuentes de datos, configuración de métricas y personalización de visualizaciones.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 20, "embed": true, "platform": "youtube"}',
    3,
    true
  ),
  (
    'analytics-docs',
    'analytics-dashboard-id',
    'doc',
    '📖 Guía de Implementación',
    'Documentación técnica completa',
    '# Analytics Dashboard - Guía Técnica\n\n## Arquitectura del Sistema\n\n### Stack Tecnológico\n- **Frontend**: Vue.js 3 + Composition API\n- **Backend**: Python FastAPI\n- **Base de Datos**: ClickHouse + Redis\n- **Visualizaciones**: Chart.js + D3.js\n- **Procesamiento**: Apache Kafka\n\n## Fuentes de Datos\n\n### Conectores Disponibles\n- Google Analytics 4\n- Facebook/Meta Ads\n- Google Ads\n- Shopify/WooCommerce\n- Custom API endpoints\n- CSV/Excel imports\n\n### Configuración de Conectores\n\n```python\n# config/connectors.py\nCONNECTORS = {\n    \"google_analytics\": {\n        \"client_id\": \"tu-client-id\",\n        \"client_secret\": \"tu-client-secret\",\n        \"view_id\": \"tu-view-id\"\n    },\n    \"facebook_ads\": {\n        \"access_token\": \"tu-access-token\",\n        \"ad_account_id\": \"act_123456789\"\n    }\n}\n```\n\n## Métricas Personalizadas\n\n### Definición de KPIs\n\n```javascript\n// frontend/src/metrics/custom.js\nexport const customMetrics = {\n  \"conversion_rate\": {\n    formula: \"(conversions / visitors) * 100\",\n    format: \"percentage\",\n    goal: 3.5\n  },\n  \"customer_lifetime_value\": {\n    formula: \"average_order_value * purchase_frequency * customer_lifespan\",\n    format: \"currency\",\n    currency: \"EUR\"\n  }\n};\n```\n\n## Deployment\n\n### Docker Compose\n\n```yaml\nversion: \"3.8\"\nservices:\n  dashboard:\n    build: .\n    ports:\n      - \"3000:3000\"\n    environment:\n      - NODE_ENV=production\n      - DATABASE_URL=clickhouse://clickhouse:9000/analytics\n  \n  clickhouse:\n    image: clickhouse/clickhouse-server\n    volumes:\n      - clickhouse_data:/var/lib/clickhouse\n```\n\n## Optimización de Performance\n\n### Índices Recomendados\n\n```sql\n-- ClickHouse optimizations\nCREATE TABLE analytics.events (\n  event_time DateTime,\n  user_id String,\n  event_name String,\n  properties Map(String, String)\n) ENGINE = MergeTree()\nORDER BY (event_time, user_id);\n```',
    null,
    '{}',
    4,
    true
  ),
  (
    'analytics-repo',
    'analytics-dashboard-id',
    'repo',
    '💻 Código Fuente Completo',
    'Repositorio GitHub con todo el código',
    'Acceso al repositorio privado con código fuente completo, incluyendo frontend Vue.js, backend Python, configuración de Docker y scripts de deployment.',
    'https://github.com/analytics/dashboard-pro',
    '{"stars": 189, "language": "Python", "last_commit": "2024-01-11", "private": true}',
    5,
    true
  );

-- Insertar bloques de contenido para E-commerce Starter Kit
INSERT INTO product_blocks (id, product_id, kind, title, subtitle, body_md, url, meta_json, sort_order, is_private) VALUES
  (
    'ecommerce-hero-video',
    'ecommerce-starter-id',
    'hero_video',
    '🛒 E-commerce Starter Kit Demo',
    'Tienda online completa en funcionamiento',
    'Ve una tienda online completa construida con nuestro starter kit, incluyendo catálogo de productos, carrito de compras, checkout con Stripe y panel administrativo.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 5, "embed": true, "platform": "youtube"}',
    1,
    false
  ),
  (
    'ecommerce-features',
    'ecommerce-starter-id',
    'text',
    '🏪 Funcionalidades Incluidas',
    'Todo lo necesario para tu tienda online',
    '## Frontend de Tienda\n\n- **Catálogo de productos** con filtros y búsqueda\n- **Carrito de compras** persistente\n- **Checkout seguro** con Stripe\n- **Cuentas de usuario** y historial de pedidos\n- **Diseño responsive** y optimizado para móvil\n\n## Panel Administrativo\n\n- **Gestión de productos** con imágenes múltiples\n- **Gestión de inventario** en tiempo real\n- **Procesamiento de órdenes**\n- **Reportes de ventas** y analytics\n- **Configuración de envíos** y taxes\n\n## Integraciones\n\n- **Stripe** para pagos\n- **SendGrid** para emails transaccionales\n- **Cloudinary** para gestión de imágenes\n- **Google Analytics** para tracking',
    null,
    '{}',
    2,
    false
  ),
  
  -- Contenido privado
  (
    'ecommerce-setup-video',
    'ecommerce-starter-id',
    'video',
    '⚡ Setup Rápido de Tienda',
    'De cero a tienda online en 30 minutos',
    'Tutorial completo para configurar tu tienda online desde cero: instalación, configuración de productos, integración de pagos y personalización de diseño.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 30, "embed": true, "platform": "youtube"}',
    3,
    true
  ),
  (
    'ecommerce-admin-video',
    'ecommerce-starter-id',
    'video',
    '👨‍💼 Gestión del Panel Admin',
    'Administra tu tienda como un profesional',
    'Aprende a usar el panel administrativo: añadir productos, gestionar inventario, procesar órdenes, configurar métodos de pago y analizar ventas.',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    '{"duration_min": 25, "embed": true, "platform": "youtube"}',
    4,
    true
  ),
  (
    'ecommerce-repo',
    'ecommerce-starter-id',
    'repo',
    '🛠️ Repositorio Completo',
    'Código fuente y configuración completa',
    'Acceso al repositorio con el código completo del starter kit, incluyendo frontend Next.js, backend API, configuración de Stripe, base de datos y scripts de deployment.',
    'https://github.com/ecommerce/starter-kit',
    '{"stars": 342, "language": "JavaScript", "last_commit": "2024-01-10", "private": true}',
    5,
    true
  ),
  (
    'ecommerce-download',
    'ecommerce-starter-id',
    'download',
    '📦 Package Completo',
    'Todo en un ZIP listo para usar',
    'Descarga que incluye:\n\n- Código fuente completo\n- Base de datos con productos de ejemplo\n- Documentación detallada\n- Templates de email personalizables\n- Configuración de deployment\n- 50 imágenes de productos stock\n- Licencia comercial extendida',
    '/attached_assets/ecommerce-starter-complete.zip',
    '{"file_size_mb": 78.5, "file_type": "zip", "version": "3.2.1", "includes": ["source", "database", "images", "docs", "templates"]}',
    6,
    true
  );

-- Generar algunos enlaces de descarga de ejemplo
INSERT INTO download_links (id, user_id, product_id, asset_id, token, expires_at, max_uses, current_uses) VALUES
  ('dl-1', 'buyer-user-id', 'task-manager-pro-id', 'task-download', encode(gen_random_bytes(16), 'hex'), now() + INTERVAL '24 hours', 3, 0),
  ('dl-2', 'buyer-user-id', 'analytics-dashboard-id', 'analytics-repo', encode(gen_random_bytes(16), 'hex'), now() + INTERVAL '24 hours', 1, 0);

-- Insertar algunos logs de autenticación de ejemplo
INSERT INTO auth_attempts (user_id, email, type, success, ip_address, created_at) VALUES
  ('admin-user-id', 'admin@businnovalabs.com', 'login', true, '127.0.0.1', now() - INTERVAL '1 hour'),
  ('test-user-id', 'test@example.com', 'login', true, '192.168.1.1', now() - INTERVAL '2 hours'),
  ('buyer-user-id', 'comprador@example.com', 'login', true, '10.0.0.1', now() - INTERVAL '30 minutes'),
  (NULL, 'hacker@evil.com', 'login', false, '198.51.100.1', now() - INTERVAL '1 day'),
  ('test-user-id', 'test@example.com', 'email_verification_success', true, '192.168.1.1', now() - INTERVAL '3 days');

-- Verificar que todo se insertó correctamente
SELECT 'Seed data inserted successfully!' as status;
SELECT 
  (SELECT COUNT(*) FROM users) as users_count,
  (SELECT COUNT(*) FROM products) as products_count,
  (SELECT COUNT(*) FROM purchases) as purchases_count,
  (SELECT COUNT(*) FROM product_blocks) as blocks_count,
  (SELECT COUNT(*) FROM download_links) as download_links_count;

-- Mostrar estadísticas del dashboard
SELECT * FROM admin_dashboard_stats;

-- Mostrar productos con sus estadísticas
SELECT 
  title,
  purchase_count,
  total_revenue,
  content_blocks_count,
  public_blocks_count,
  private_blocks_count
FROM product_stats
ORDER BY total_revenue DESC;