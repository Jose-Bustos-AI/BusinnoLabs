# 🚀 Businnovalabs - microSaaS Marketplace Platform

Una plataforma completa de marketplace "Show & Sell" especializada en la venta de productos microSaaS listos para implementar.

[![CI Status](https://github.com/tu-usuario/businnovalabs/workflows/CI/badge.svg)](https://github.com/tu-usuario/businnovalabs/actions)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)

## ✨ Características Principales

- 🛒 **Marketplace Completo**: Catálogo de productos con filtros avanzados y búsqueda
- 💳 **Integración Stripe**: Pagos seguros con Stripe Checkout y webhooks
- 🔐 **Autenticación Robusta**: Sistema completo con verificación de email
- 📦 **Contenido Modular**: Sistema de bloques de contenido público/privado
- 🎥 **Videos Embebidos**: Integración nativa con YouTube
- 📁 **Descargas Seguras**: Enlaces temporales con validación de compra
- 👨‍💼 **Panel Admin**: Gestión completa de productos y contenido
- 📧 **Emails Transaccionales**: Integración con SendGrid
- 🌐 **Responsive Design**: Optimizado para móvil y desktop

## 🏗️ Stack Tecnológico

### Frontend
- **React 18** con TypeScript
- **Vite** para desarrollo rápido
- **TailwindCSS + shadcn/ui** para componentes
- **Zustand** para gestión de estado
- **TanStack React Query** para datos del servidor

### Backend  
- **Node.js + Express.js**
- **PostgreSQL** con Drizzle ORM
- **Autenticación basada en sesiones**
- **Integración completa con Stripe**
- **SendGrid** para emails

### Infraestructura
- **Docker** y Docker Compose
- **GitHub Actions** para CI/CD
- **Replit** deployment ready
- **Nginx** para reverse proxy

## 🚀 Inicio Rápido

### Desarrollo Local

```bash
# Clonar repositorio
git clone https://github.com/tu-usuario/businnovalabs.git
cd businnovalabs

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus valores

# Inicializar base de datos
npm run db:push
npm run db:seed

# Iniciar aplicación
npm run dev
```

La aplicación estará disponible en: **http://localhost:5000**

### Con Docker

```bash
# Iniciar todos los servicios
docker-compose up -d

# Ver logs
docker-compose logs -f app

# Acceder a la aplicación
curl http://localhost:5000/api/products
```

## 📚 Documentación

### Guías de Configuración
- [🏠 Configuración Local](docs/SETUP_LOCAL.md) - Setup paso a paso
- [🔧 Variables de Entorno](docs/ENV_VARS.md) - Configuración completa
- [🗄️ Schema de Base de Datos](docs/DB_SCHEMA.md) - Estructura y relaciones

### Despliegue
- [🚀 Deploy en Replit](docs/DEPLOY_REPLIT.md) - Deploy rápido y simple
- [🐳 Deploy con Docker](docs/DEPLOY_DOCKER.md) - Producción escalable

### Uso y Administración
- [👨‍💼 Panel de Administración](docs/ADMIN.md) - Gestión de productos
- [📋 Modelo de Contenido](docs/CONTENT_MODEL.md) - Tipos de bloques
- [✅ Tests QA](docs/QA_SMOKE.md) - Checklist de pruebas

### Documentación Técnica
- [📖 Visión General del Proyecto](docs/README_PROJECT.md) - Arquitectura completa

## 🔑 Cuentas de Prueba

```
👤 Admin:
Email: admin@businnovalabs.com
Password: admin123

👤 Usuario Test:
Email: test@example.com  
Password: test123

💳 Tarjetas Stripe Test:
Éxito: 4242 4242 4242 4242
Fallo: 4000 0000 0000 0002
```

## 🛠️ Scripts Disponibles

```bash
# Desarrollo
npm run dev              # Iniciar en modo desarrollo
npm run build           # Construir para producción
npm run start           # Iniciar en modo producción

# Base de Datos  
npm run db:push         # Aplicar schema
npm run db:seed         # Cargar datos de ejemplo
npm run db:reset        # Reset completo (solo desarrollo)
npm run db:studio       # Abrir Drizzle Studio

# Calidad de Código
npm run type-check      # Verificar tipos TypeScript
npm run test           # Ejecutar tests (próximamente)
```

## 🌟 Características del Proyecto

### 🎯 Sistema de Productos
- **Gestión Completa**: Crear, editar y gestionar productos microSaaS
- **Contenido Estructurado**: Sistema modular con 10+ tipos de bloques
- **Visibilidad Granular**: Contenido público para marketing, privado para compradores

### 💰 Procesamiento de Pagos
- **Stripe Checkout**: Experiencia de pago optimizada
- **Webhooks Idempotentes**: Manejo robusto de confirmaciones de pago
- **Seguridad**: Validación de keys de desarrollo/producción

### 🔐 Autenticación y Seguridad
- **Verificación de Email**: Obligatoria para acceso a checkout
- **Sesiones Seguras**: Gestión robusta de autenticación
- **Auditoría**: Log completo de intentos de autenticación

### 📦 Descargas y Contenido Privado
- **Enlaces Temporales**: Tokens con expiración y límite de usos
- **Validación de Acceso**: Verificación automática de compra
- **Contenido Modular**: Videos, documentación, código fuente, descargas

## 🚧 Roadmap

### Próximas Características
- [ ] Tests automatizados completos
- [ ] Sistema de afiliados
- [ ] Marketplace multi-vendor
- [ ] API pública para integraciones
- [ ] Analytics avanzados
- [ ] Soporte multi-idioma

### Optimizaciones Técnicas
- [ ] Cache con Redis
- [ ] CDN para assets estáticos
- [ ] Optimización de performance
- [ ] Rate limiting
- [ ] Monitoring y alertas

## 🤝 Contribuir

1. Fork el proyecto
2. Crea tu rama de feature (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -m 'Añadir nueva funcionalidad'`)
4. Push a la rama (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

## 📧 Soporte

- 📖 **Documentación**: [Guías completas](docs/)
- 🐛 **Issues**: [GitHub Issues](https://github.com/tu-usuario/businnovalabs/issues)
- 💬 **Discusiones**: [GitHub Discussions](https://github.com/tu-usuario/businnovalabs/discussions)

## 📄 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🙏 Reconocimientos

- **Stripe** por la excelente integración de pagos
- **Drizzle ORM** por la gestión de base de datos type-safe
- **shadcn/ui** por los componentes de interfaz
- **Replit** por la plataforma de desarrollo y deploy

---

**Businnovalabs** - Construido con ❤️ para el ecosistema microSaaS