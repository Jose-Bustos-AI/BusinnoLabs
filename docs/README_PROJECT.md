# Businnovalabs - microSaaS Marketplace Platform

## Visión General

Businnovalabs es una plataforma de marketplace "Show & Sell" especializada en la venta de productos microSaaS listos para implementar. La plataforma opera bajo un modelo de catálogo donde los clientes pueden navegar productos microSaaS a través de páginas públicas (con video y descripción), realizar compras, y luego acceder a zonas privadas con videos de instalación, documentación, código fuente y plantillas.

A diferencia de las plataformas SaaS tradicionales, Businnovalabs sigue un modelo de "cómpralo, descárgalo, impleméntalo" en lugar de alojar demos en vivo.

## Arquitectura del Sistema

### Stack Tecnológico

**Frontend:**
- React 18 con TypeScript
- Vite para desarrollo y construcción
- Wouter para enrutamiento ligero
- TailwindCSS + shadcn/ui para componentes
- Zustand para gestión de estado global
- TanStack React Query para estado del servidor
- React Hook Form + Zod para formularios

**Backend:**
- Node.js + Express.js
- PostgreSQL con Drizzle ORM
- Autenticación basada en sesiones
- Integración completa con Stripe
- SendGrid para emails transaccionales

**Base de Datos:**
- PostgreSQL como base de datos principal
- Schema relacional con entidades: usuarios, productos, compras, bloques de contenido
- Soporte para contenido público/privado
- Sistema de assets descargables con enlaces seguros

### Características Principales

1. **Marketplace Público:** Catálogo de productos con filtros, búsqueda y previsualizaciones
2. **Sistema de Pagos:** Integración completa con Stripe Checkout y webhooks
3. **Gestión de Contenido:** Sistema modular de bloques de contenido (videos, documentos, descargas)
4. **Áreas Privadas:** Acceso post-compra a recursos exclusivos
5. **Panel de Administración:** Gestión completa de productos y contenido
6. **Autenticación Robusta:** Verificación de email, gestión de sesiones
7. **Descargas Seguras:** Enlaces temporales con validación de compra

## Modelo de Negocio

- **Productos digitales:** Venta de soluciones microSaaS completas
- **Contenido premium:** Acceso a documentación, código fuente y tutoriales post-compra
- **Marketplace escalable:** Soporte para múltiples vendedores (futuro)

## Documentación Técnica

- [Configuración Local](./SETUP_LOCAL.md)
- [Despliegue en Replit](./DEPLOY_REPLIT.md)
- [Variables de Entorno](./ENV_VARS.md)
- [Schema de Base de Datos](./DB_SCHEMA.md)
- [Modelo de Contenido](./CONTENT_MODEL.md)
- [Panel de Administración](./ADMIN.md)
- [Pruebas QA](./QA_SMOKE.md)

## Estado del Proyecto

✅ **Completado:**
- Autenticación completa con verificación de email
- Integración de pagos con Stripe
- Sistema de contenido modular
- Panel de administración funcional
- Descargas seguras implementadas

🚧 **En Desarrollo:**
- Optimización de performance
- Tests automatizados
- Documentación completa

📋 **Roadmap:**
- Multi-vendor marketplace
- Sistema de afiliados
- Analytics avanzados
- API pública