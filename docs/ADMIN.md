# Panel de Administración - Businnovalabs

## Acceso al Panel de Admin

### Requisitos
- Cuenta de usuario con privilegios de administrador (`is_admin: true`)
- Email verificado
- Acceso al sistema

### URL de Acceso
- **Local**: http://localhost:5000/admin
- **Producción**: https://tu-dominio.replit.app/admin

### Credenciales por Defecto
```
Email: admin@businnovalabs.com
Password: admin123
```

⚠️ **Importante**: Cambia la contraseña por defecto en producción.

## Dashboard Principal

Al acceder al admin verás el dashboard con métricas clave:

### Estadísticas en Tiempo Real
- **Total de Productos**: Productos activos en el catálogo
- **Ventas Totales**: Número de compras completadas
- **Ingresos Totales**: Suma de todos los pagos exitosos
- **Usuarios Verificados**: Usuarios con email confirmado

### Secciones Principales
1. **Gestión de Productos** - Crear, editar y gestionar productos
2. **Gestión de Compras** - Ver y gestionar transacciones
3. **Gestión de Usuarios** - Administrar cuentas de usuario (próximamente)

## Gestión de Productos

### Crear Nuevo Producto

1. Haz clic en **"Crear Producto"**
2. Completa el formulario paso a paso:

#### Paso 1: Información Básica
- **Título**: Nombre del producto (ej: "Task Manager Pro")
- **Slug**: URL amigable (se genera automáticamente)
- **Descripción Corta**: Resumen en una línea
- **Precio**: Precio en euros (formato: 149.00)

#### Paso 2: Contenido Visual  
- **Descripción Completa**: Descripción detallada del producto
- **URL de Imagen**: Link a imagen principal (recomendado: 800x600px)
- **URL de Video**: Video promocional opcional

#### Paso 3: Tags & Tecnologías
- **Tags**: Etiquetas para categorización (ej: productivity, management)
- **Tecnologías**: Stack técnico (ej: React, Node.js, PostgreSQL)

#### Paso 4: Vista Previa
- Revisa toda la información
- Ve cómo se verá el producto en el catálogo
- Porcentaje de completitud debe ser >80%

#### Paso 5: Gestión de Contenido
- Sistema avanzado de bloques de contenido
- Añadir videos, documentación, descargas
- Configurar visibilidad público/privado

### Editar Producto Existente

1. Busca el producto en la lista
2. Haz clic en el botón **"Editar"**
3. Modifica los campos necesarios
4. Guarda los cambios

### Gestión de Contenido (Paso 5)

Esta es la característica más potente del admin, permite crear contenido estructurado:

#### Tipos de Contenido Disponibles

1. **Texto**: Contenido en Markdown
2. **Video**: Videos de YouTube o enlaces externos  
3. **Requisitos**: Especificaciones técnicas
4. **FAQ**: Preguntas frecuentes
5. **Documentación**: Guías técnicas completas
6. **Repositorio**: Enlaces a código fuente
7. **Descarga**: Archivos ZIP y recursos
8. **Enlaces Rápidos**: Links útiles
9. **Changelog**: Historial de cambios

#### Proceso de Añadir Contenido

1. **Seleccionar Tipo**: Cambia de "Texto" a "Video" (o el tipo que necesites)
2. **Completar Formulario**:
   - **Título**: Nombre descriptivo
   - **Subtítulo**: Descripción breve (opcional)
   - **URL**: Para videos, repos y descargas
   - **Contenido**: Descripción en Markdown
   - **Orden**: Posición en la página (1, 2, 3...)
   - **Visibilidad**: Público o Privado

3. **Configuración Específica**:
   - **Para Videos**: Duración en minutos
   - **Para Descargas**: Tamaño de archivo
   - **Para Repositorios**: Información del repo

4. **Guardar**: Haz clic en "Añadir Bloque de Contenido"

#### Ejemplo: Añadir Video Tutorial

```
Tipo: Video
Título: 🔧 Tutorial de Instalación Completa
Subtítulo: Instalación paso a paso en 15 minutos
URL: https://www.youtube.com/embed/dQw4w9WgXcQ
Contenido: Video tutorial que te guía a través del proceso...
Duración: 15 minutos
Orden: 5
Visibilidad: Privado (solo compradores)
```

### Gestionar Bloques Existentes

- **Ver**: Lista de bloques existentes con badges de tipo y visibilidad
- **Editar**: Modifica bloques existentes (próximamente)
- **Eliminar**: Botón X para remover bloques
- **Reordenar**: Cambia el orden de aparición

## Gestión de Compras

### Ver Transacciones

Accede a la lista completa de compras realizadas:

- **Usuario**: Quién compró
- **Producto**: Qué producto compró
- **Monto**: Cantidad pagada
- **Estado**: pending, completed, failed, refunded
- **Fecha**: Cuándo se realizó la compra
- **Método**: stripe, paypal, etc.

### Estados de Compra

- **pending**: Pago iniciado pero no completado
- **completed**: ✅ Pago exitoso, acceso otorgado
- **failed**: ❌ Pago falló
- **refunded**: 💰 Compra reembolsada

### Acciones Disponibles

- **Ver Detalles**: Información completa de la transacción
- **Reembolsar**: Procesar reembolso (próximamente)
- **Regenerar Acceso**: Reactivar acceso a contenido privado (próximamente)

## Flujo de Trabajo Recomendado

### 1. Crear Estructura Base del Producto
- Información básica (título, precio, descripción)
- Imagen y video promocional  
- Tags y tecnologías

### 2. Añadir Contenido Público (Marketing)
- Video hero/demostración
- Lista de características principales
- Requisitos del sistema
- FAQ básicas

### 3. Crear Contenido Privado (Post-Compra)
- Tutoriales de instalación
- Documentación técnica
- Acceso a repositorios
- Archivos descargables
- Guías avanzadas

### 4. Orden Recomendado de Contenido
```
1. Hero Video (público)
2. Características (público)  
3. Requisitos (público)
4. FAQ (público)
---
5. Tutorial Instalación (privado)
6. Configuración (privado)
7. Documentación (privado)
8. Código Fuente (privado)
9. Descargas (privado)
10. Enlaces Útiles (público)
```

### 5. Activar y Publicar
- Revisar vista previa
- Asegurar >80% completitud
- Activar producto (is_active: true)

## Consejos y Mejores Prácticas

### Para Videos
- **URLs de YouTube**: Usa formato embed (`/embed/VIDEO_ID`)
- **Duración Óptima**: Videos públicos <5min, privados <30min
- **Títulos Descriptivos**: Incluye emojis para mejor UX
- **Calidad**: Mínimo 720p, idealmente 1080p

### Para Contenido
- **Markdown**: Usa headers (##), listas y código (```)
- **Íconos**: Añade emojis a títulos para visual appeal
- **Estructura**: Organiza contenido de general a específico
- **Actualización**: Mantén versiones y fechas actualizadas

### Para Descargas
- **Organización**: Estructura clara de archivos en ZIPs
- **Documentación**: Incluye README en cada descarga
- **Tamaños**: Especifica siempre el tamaño del archivo
- **Versionado**: Usa versionado semántico (2.1.0)

### SEO y Marketing
- **Títulos**: Descriptivos y con keywords
- **Descripciones**: Detalladas pero concisas
- **Tags**: Relevantes para búsquedas
- **Imágenes**: Optimizadas y atractivas

## Troubleshooting

### Problemas Comunes

**El campo URL no aparece**
- Solución: Cambia el tipo de contenido a "Video", "Repositorio" o "Descarga"

**Error al guardar producto**
- Verificar: Título, precio y descripción están completos
- Verificar: No hay errores de validación

**Video no se muestra**
- Usar formato embed de YouTube
- Verificar que la URL es accesible

**Bloque no aparece en la página**
- Verificar el orden (sort_order)
- Comprobar visibilidad público/privado
- Refrescar la página del producto

### Logs y Debugging

Para debugging avanzado, revisa:
- Console del navegador (F12)
- Logs del servidor en Replit
- Network tab para errores de API

### Contacto Técnico

Para problemas técnicos o bugs:
- Documenta el error específico
- Incluye pasos para reproducir
- Reporta al equipo de desarrollo