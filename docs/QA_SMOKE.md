# Tests QA - Businnovalabs

## Checklist de Pruebas End-to-End

### 🔧 Configuración Inicial

#### Entorno de Pruebas
- [ ] Base de datos limpia con seed data
- [ ] Variables de entorno configuradas (.env)
- [ ] Stripe en modo test
- [ ] SendGrid configurado (o logs en consola)
- [ ] Aplicación corriendo en http://localhost:5000

#### Datos de Prueba
```
Admin: admin@businnovalabs.com / admin123
Usuario: test@example.com / test123
Comprador: comprador@example.com / test123

Stripe Test Cards:
- Éxito: 4242 4242 4242 4242
- Fallo: 4000 0000 0000 0002
```

### 🏠 Página Principal y Navegación

#### Carga Inicial
- [ ] Página principal carga correctamente
- [ ] Header con logo y navegación visible
- [ ] Catálogo de productos se muestra
- [ ] Footer con enlaces funcionales

#### Productos en Catálogo
- [ ] Al menos 3 productos visibles
- [ ] Imágenes de productos cargan
- [ ] Precios y descripciones mostrados
- [ ] Botón "Ver Detalles" funcional

### 👤 Sistema de Autenticación

#### Registro de Usuario
- [ ] Formulario de registro accesible
- [ ] Registro con email válido exitoso
- [ ] Email de verificación enviado (o logueado)
- [ ] Error mostrado para email duplicado
- [ ] Validación de campos funciona

#### Verificación de Email
- [ ] Token de verificación válido funciona
- [ ] Usuario puede hacer login post-verificación
- [ ] Token expirado muestra error apropiado
- [ ] Token inválido rechazado

#### Login/Logout
- [ ] Login con credenciales correctas exitoso
- [ ] Error mostrado para credenciales incorrectas
- [ ] Sesión persiste al navegar
- [ ] Logout funciona correctamente
- [ ] Redirects post-login funcionan

### 📦 Página de Producto

#### Contenido Público
- [ ] Información básica del producto visible
- [ ] Video hero se reproduce (si existe)
- [ ] Características listadas correctamente
- [ ] Requisitos del sistema mostrados
- [ ] FAQ accesible
- [ ] Precio y botón compra visibles

#### Botón de Compra (Usuario No Autenticado)
- [ ] Redirect a login al hacer clic
- [ ] Post-login redirect de vuelta al producto
- [ ] Flujo completo funcional

#### Botón de Compra (Usuario Sin Verificar)
- [ ] Mensaje de verificación requerida
- [ ] Enlace para reenviar verificación
- [ ] No permite acceso a checkout

### 💳 Proceso de Compra (Stripe)

#### Pre-Compra (Usuario Verificado)
- [ ] Botón "Comprar Ahora" accesible
- [ ] Información del producto en checkout
- [ ] Precio correcto mostrado

#### Stripe Checkout
- [ ] Redirección a Stripe exitosa
- [ ] Información del producto visible en Stripe
- [ ] Monto correcto en checkout
- [ ] Formulario de pago funcional

#### Pago Exitoso
- [ ] Tarjeta 4242 4242 4242 4242 procesada
- [ ] Redirección a página de éxito
- [ ] Mensaje de confirmación mostrado
- [ ] Redirect automático a contenido privado

#### Pago Fallido  
- [ ] Tarjeta 4000 0000 0000 0002 rechazada
- [ ] Error mostrado en Stripe
- [ ] Usuario puede reintentar pago
- [ ] No se crea compra en base de datos

#### Post-Compra
- [ ] Registro creado en tabla `purchases`
- [ ] Estado "completed" asignado
- [ ] Usuario tiene acceso a contenido privado

### 🔒 Contenido Privado (Post-Compra)

#### Acceso Autorizado
- [ ] Página `/account/product/:id` accesible
- [ ] Contenido privado visible
- [ ] Videos privados se muestran
- [ ] Documentación accesible
- [ ] Enlaces de descarga activos

#### Videos Privados
- [ ] Videos se reproducen correctamente
- [ ] URLs de YouTube embebidas funcionan
- [ ] Información de duración mostrada
- [ ] Navegación entre videos fluida

#### Descargas Seguras
- [ ] Enlaces de descarga generan tokens
- [ ] `/api/assets/link/:id` devuelve token válido
- [ ] `/d/:token` redirige o sirve archivo
- [ ] Token expira según configuración
- [ ] Límite de usos respetado
- [ ] Usuario sin compra rechazado

### 👨‍💼 Panel de Administración

#### Acceso Admin
- [ ] Login como admin exitoso
- [ ] Dashboard admin accesible en `/admin`
- [ ] Estadísticas mostradas correctamente
- [ ] Usuario normal no puede acceder

#### Gestión de Productos
- [ ] Lista de productos visible
- [ ] Botón "Crear Producto" funcional
- [ ] Modal de creación se abre

#### Creación de Producto (Pasos 1-4)
- [ ] Paso 1: Información básica guardada
- [ ] Paso 2: Contenido visual actualizado
- [ ] Paso 3: Tags y tecnologías añadidos
- [ ] Paso 4: Vista previa funcional
- [ ] Navegación entre pasos fluida

#### Gestión de Contenido (Paso 5)
- [ ] Paso 5 accesible desde paso 4
- [ ] Lista de bloques existentes mostrada
- [ ] Formulario "Añadir Bloque" visible

#### Añadir Bloque de Video
- [ ] Cambiar tipo a "Video" muestra campo URL
- [ ] Campo duración aparece para videos
- [ ] Título y subtítulo guardados
- [ ] URL de YouTube validada
- [ ] Visibilidad público/privado funciona
- [ ] Orden (sort_order) respetado

#### Añadir Otros Tipos de Bloques
- [ ] Tipo "Texto" funciona
- [ ] Tipo "Documentación" guarda Markdown
- [ ] Tipo "Repositorio" acepta URLs GitHub
- [ ] Tipo "Descarga" maneja archivos
- [ ] Tipo "FAQ" formatea correctamente

#### Eliminar Bloques
- [ ] Botón X elimina bloque
- [ ] Confirmación mostrada
- [ ] Bloque removido de base de datos
- [ ] Lista actualizada inmediatamente

### 📊 Gestión de Compras (Admin)

#### Lista de Compras
- [ ] Todas las compras mostradas
- [ ] Información completa visible
- [ ] Estados correctos (completed, pending, etc.)
- [ ] Fechas formateadas apropiadamente
- [ ] Filtros funcionales (si existen)

### 🔍 Casos Edge y Errores

#### Autenticación
- [ ] Acceso a rutas protegidas sin login redirect
- [ ] Token expirado maneja graciosamente
- [ ] Múltiples sesiones funcionan
- [ ] Logout limpia sesión completamente

#### Pagos
- [ ] Webhook duplicado no crea doble compra
- [ ] Sesión Stripe expirada maneja error
- [ ] Usuario compra mismo producto dos veces (debe prevenir)
- [ ] Refund marca compra como "refunded"

#### Contenido
- [ ] URLs de video inválidas no rompen página
- [ ] Imágenes rotas muestran placeholder
- [ ] Markdown malformado renderiza seguro
- [ ] Archivos de descarga faltantes muestran error

#### Admin
- [ ] Campos requeridos validan en frontend
- [ ] Errores de servidor mostrados al usuario
- [ ] Formulario maneja caracteres especiales
- [ ] Slug duplicado previene creación

### 🚨 Seguridad

#### Autenticación y Autorización
- [ ] Rutas admin protegidas para usuarios normales
- [ ] Contenido privado inaccesible sin compra
- [ ] Tokens de descarga expiran correctamente
- [ ] Sesiones invalidan al logout

#### Validación de Entrada
- [ ] SQL injection prevenida
- [ ] XSS filtrado en campos de texto
- [ ] CSRF tokens en formularios críticos
- [ ] Rate limiting en endpoints sensibles

#### Manejo de Archivos
- [ ] Descargas validadas por usuario/compra
- [ ] Archivos servidos con headers correctos
- [ ] No directory traversal en rutas de archivo

### 📈 Performance

#### Tiempos de Carga
- [ ] Página principal <3 segundos
- [ ] Página de producto <2 segundos
- [ ] Admin dashboard <2 segundos
- [ ] Stripe checkout redirect <1 segundo

#### Base de Datos
- [ ] Queries optimizadas (no N+1)
- [ ] Índices funcionando correctamente
- [ ] Conexiones de BD manejadas eficientemente

### 🌐 Cross-Browser y Responsive

#### Navegadores
- [ ] Chrome (desktop/mobile)
- [ ] Firefox (desktop/mobile)
- [ ] Safari (desktop/mobile)
- [ ] Edge (desktop)

#### Dispositivos
- [ ] Desktop (1920x1080)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)
- [ ] Mobile grande (414x896)

### 📧 Emails

#### SendGrid Activo
- [ ] Email de verificación enviado
- [ ] Email de compra exitosa enviado
- [ ] Email de reestablecimiento (si implementado)
- [ ] Templates renderizados correctamente

#### Fallback Sin SendGrid
- [ ] Emails logueados en consola
- [ ] Información completa en logs
- [ ] Links de verificación válidos

## Automatización de Tests

### Scripts de Test
```bash
# Test de conexión básica
curl http://localhost:5000 -I

# Test de API health
curl http://localhost:5000/api/products

# Test de autenticación
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'
```

### Datos de Prueba Consistentes
```sql
-- Verificar datos de seed
SELECT COUNT(*) FROM products WHERE is_active = true; -- Debe ser 3
SELECT COUNT(*) FROM users WHERE email_verified = true; -- Debe ser 3
SELECT COUNT(*) FROM purchases WHERE status = 'completed'; -- Debe ser 3
SELECT COUNT(*) FROM product_blocks; -- Debe ser >10
```

## Reportes de Bugs

### Información Requerida
- **Browser**: Navegador y versión
- **Pasos**: Secuencia para reproducir
- **Esperado**: Comportamiento esperado
- **Actual**: Comportamiento observado
- **Logs**: Errores de consola relevantes
- **Screenshot**: Si es visual

### Prioridades
- **P0 Crítico**: App no funciona, pagos fallan
- **P1 Alto**: Funcionalidad principal rota
- **P2 Medio**: Funcionalidad secundaria afectada
- **P3 Bajo**: Cosmético o edge case

### Template de Bug
```
**Título**: Breve descripción del bug

**Pasos para reproducir**:
1. Ir a página X
2. Hacer clic en Y
3. Completar formulario Z

**Resultado esperado**: El sistema debería...
**Resultado actual**: El sistema hace...

**Entorno**: Chrome 120, macOS
**Logs**: [Pegar errores de consola]
**Prioridad**: P1
```