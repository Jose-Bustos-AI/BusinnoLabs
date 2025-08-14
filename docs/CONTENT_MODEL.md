# Modelo de Contenido - Businnovalabs

## Visión General

Businnovalabs utiliza un sistema de bloques de contenido modular que permite crear páginas de producto ricas y estructuradas. Cada producto puede tener múltiples bloques de diferentes tipos, tanto públicos (visible para todos) como privados (solo para compradores).

## Tipos de Bloques Disponibles

### 1. Hero Video (`hero_video`)

Video principal del producto que se muestra prominentemente.

**Campos:**
- `title`: Título del video
- `subtitle`: Descripción corta
- `url`: URL del video (YouTube embed recomendado)
- `meta_json`: Metadatos específicos

**Ejemplo meta_json:**
```json
{
  "duration_min": 3,
  "embed": true,
  "platform": "youtube",
  "thumbnail_url": "https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg"
}
```

### 2. Video Tutorial (`video`)

Videos explicativos, tutoriales o demostraciones.

**Campos:**
- `title`: Título del tutorial
- `subtitle`: Descripción del contenido
- `body_md`: Descripción detallada en Markdown
- `url`: URL del video
- `is_private`: Si es solo para compradores

**Ejemplo meta_json:**
```json
{
  "duration_min": 15,
  "embed": true,
  "platform": "youtube",
  "difficulty": "beginner|intermediate|advanced",
  "topics": ["installation", "configuration", "api"]
}
```

### 3. Contenido de Texto (`text`)

Contenido enriquecido en formato Markdown.

**Campos:**
- `title`: Título de la sección
- `subtitle`: Subtítulo opcional
- `body_md`: Contenido completo en Markdown

**Ejemplo de uso:**
- Descripciones detalladas de características
- Guías paso a paso
- Explicaciones técnicas
- Comparaciones

### 4. Documentación (`doc`)

Documentación técnica completa.

**Campos:**
- `title`: Título del documento
- `body_md`: Documentación completa en Markdown
- `meta_json`: Metadatos del documento

**Ejemplo meta_json:**
```json
{
  "format": "markdown|pdf|html",
  "version": "2.1.0",
  "last_updated": "2024-01-12",
  "sections": ["installation", "api", "examples", "troubleshooting"],
  "estimated_read_time": 25
}
```

### 5. Repositorio (`repo`)

Enlaces a repositorios de código fuente.

**Campos:**
- `title`: Nombre del repositorio
- `subtitle`: Descripción breve
- `url`: URL del repositorio (GitHub, GitLab, etc.)
- `body_md`: Instrucciones adicionales

**Ejemplo meta_json:**
```json
{
  "stars": 247,
  "language": "TypeScript",
  "last_commit": "2024-01-12",
  "private": true,
  "size_kb": 1250,
  "license": "MIT"
}
```

### 6. Descarga (`download`)

Archivos descargables (ZIP, documentos, assets).

**Campos:**
- `title`: Nombre del archivo/paquete
- `subtitle`: Qué incluye la descarga
- `url`: Ruta al archivo o ID del asset
- `body_md`: Descripción detallada del contenido

**Ejemplo meta_json:**
```json
{
  "file_size_mb": 45.2,
  "file_type": "zip",
  "version": "2.1.0",
  "includes": ["source", "docs", "videos", "templates"],
  "checksum": "sha256:abc123...",
  "expires_after_days": 365
}
```

### 7. FAQ (`faq`)

Preguntas frecuentes estructuradas.

**Campos:**
- `title`: Título de la sección FAQ
- `body_md`: Preguntas y respuestas en formato Markdown

**Formato en body_md:**
```markdown
## ¿Cómo instalo el producto?

Para instalar el producto, sigue estos pasos:
1. Descarga el archivo ZIP
2. Extrae el contenido
3. Ejecuta `npm install`

## ¿Qué requisitos necesito?

Los requisitos mínimos son:
- Node.js 18+
- PostgreSQL 14+
- 2GB RAM
```

### 8. Requisitos (`requirements`)

Requisitos técnicos del sistema.

**Campos:**
- `title`: Título de los requisitos
- `body_md`: Lista detallada de requisitos

**Ejemplo meta_json:**
```json
{
  "categories": ["system", "software", "hardware"],
  "minimum_requirements": true,
  "recommended_specs": true,
  "supported_os": ["windows", "macos", "linux"]
}
```

### 9. Changelog (`changelog`)

Historial de cambios y actualizaciones.

**Campos:**
- `title`: Título del changelog
- `body_md`: Historial de versiones en Markdown

**Formato en body_md:**
```markdown
# Changelog

## [2.1.0] - 2024-01-12
### Added
- Nueva funcionalidad de reportes
- Integración con Slack
- Dashboard mejorado

### Fixed
- Corrección de bug en autenticación
- Mejora de performance en consultas

## [2.0.0] - 2023-12-15
### Breaking Changes
- API v2 implementada
- Nueva estructura de base de datos
```

### 10. Enlaces Rápidos (`quick_links`)

Enlaces útiles y recursos adicionales.

**Campos:**
- `title`: Título de la sección
- `body_md`: Lista de enlaces en Markdown

**Ejemplo body_md:**
```markdown
## Enlaces Útiles

- [📖 Documentación oficial](https://docs.producto.com)
- [💬 Comunidad Discord](https://discord.gg/producto)
- [🐛 Reportar bugs](https://github.com/producto/issues)
- [📧 Soporte técnico](mailto:support@producto.com)
- [🎥 Canal YouTube](https://youtube.com/c/producto)
```

## Gestión de Visibilidad

### Contenido Público (`is_private: false`)

Visible para todos los visitantes, usado para:
- Marketing y demostración
- Características generales del producto
- Videos promocionales
- FAQ básicas
- Requisitos del sistema

### Contenido Privado (`is_private: true`)

Solo visible para usuarios que compraron el producto:
- Tutoriales de instalación
- Código fuente y repositorios
- Documentación técnica completa
- Archivos descargables
- Videos avanzados de configuración

## Orden y Organización

### Campo `sort_order`

Controla el orden de aparición de los bloques:
- `1-10`: Contenido principal (hero, features, requirements)
- `11-50`: Contenido público detallado
- `51-100`: Contenido privado (instalación, tutorials)
- `101+`: Recursos adicionales (downloads, repos)

### Recomendaciones de Estructura

```
1. Hero Video (público)
2. Requirements (público)
3. Features/Text (público)
4. FAQ (público)
5. Installation Video (privado)
6. Configuration Video (privado) 
7. API Tutorial Video (privado)
8. Documentation (privado)
9. Repository (privado)
10. Complete Download (privado)
11. Quick Links (público/privado)
12. Changelog (público)
```

## Ejemplos de Uso en Admin

### Crear Video Tutorial

```javascript
{
  kind: "video",
  title: "🔧 Tutorial de Instalación Completa",
  subtitle: "Instalación paso a paso en 15 minutos",
  body_md: "Video tutorial que te guía...",
  url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
  meta_json: {
    duration_min: 15,
    embed: true,
    platform: "youtube"
  },
  sort_order: 5,
  is_private: true
}
```

### Crear Documentación

```javascript
{
  kind: "doc",
  title: "📚 Documentación Técnica Completa",
  subtitle: "Guía completa de desarrollador",
  body_md: "# Documentación\n\n## Instalación...",
  meta_json: {
    version: "2.1.0",
    estimated_read_time: 25,
    sections: ["installation", "api", "examples"]
  },
  sort_order: 8,
  is_private: true
}
```

### Crear Descarga

```javascript
{
  kind: "download",
  title: "📦 Descarga Completa del Proyecto", 
  subtitle: "ZIP con código fuente y extras",
  body_md: "Incluye:\n- Código fuente\n- Documentación PDF...",
  url: "/attached_assets/product-complete.zip",
  meta_json: {
    file_size_mb: 45.2,
    file_type: "zip",
    version: "2.1.0"
  },
  sort_order: 9,
  is_private: true
}
```

## Mejores Prácticas

### Para Videos
- Usa URLs de embed de YouTube para mejor integración
- Incluye duración en meta_json
- Añade subtítulos descriptivos
- Videos públicos: máximo 5 minutos
- Videos privados: hasta 30 minutos

### Para Documentación
- Usa Markdown para formato rico
- Estructura con headers (##, ###)
- Incluye ejemplos de código con ```
- Añade índice al inicio si es largo
- Mantén actualizada la versión

### Para Descargas
- Especifica claramente qué incluye
- Añade tamaño del archivo
- Usa checksums para verificación
- Estructura los archivos lógicamente
- Incluye README en cada ZIP

### Organización General
- Mantén orden lógico con sort_order
- Balance entre contenido público/privado
- Usa íconos en títulos para mejor UX
- Subtítulos claros y descriptivos
- Meta_json consistente por tipo