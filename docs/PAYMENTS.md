# Sistema de Pagos - Businnovalabs

## Configuración de Variables de Entorno

Las siguientes variables son requeridas para el funcionamiento del sistema de pagos:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_... # Clave secreta de Stripe para API
STRIPE_WEBHOOK_SECRET=whsec_... # Secret para verificar webhooks de Stripe

# APP Configuration (OBLIGATORIO PARA DEPLOY)
APP_BASE_URL=https://your-repl.your-username.replit.dev # URL base de la aplicación
```

### Notas Importantes sobre APP_BASE_URL

- **OBLIGATORIO para producción**: APP_BASE_URL debe estar configurado en deployment
- **Desarrollo**: Si APP_BASE_URL no está configurada, se construye dinámicamente desde headers de request
- **Evita localhost**: Resuelve problemas de redirección con Stripe checkout
- **Formato**: https://your-domain.com (sin trailing slash)

## Endpoints del Sistema de Pagos

### 1. Iniciar Checkout Session
**POST** `/api/checkout/sessions`

**Autenticación:** Requiere usuario logueado y email verificado

**Body:**
```json
{
  "productId": "uuid-del-producto"
}
```

**Validaciones:**
- Usuario autenticado (`session.userId`)
- Email verificado (`requireVerifiedEmailForCheckout` middleware)
- Producto existe y está activo
- Usuario no posee ya el producto

**Respuesta de Éxito:**
```json
{
  "url": "https://checkout.stripe.com/pay/cs_test_..."
}
```

**Errores Posibles:**
- `401` - No autenticado
- `400` - Product ID requerido / Ya tienes este producto
- `404` - Producto no encontrado
- `500` - Error al crear sesión de checkout

### 2. Payment Verification Endpoint
**GET** `/api/payments/verify`

**Autenticación:** No requerida (endpoint público post-checkout)

**Parámetros:**
- `session_id` (query, obligatorio): Session ID del Stripe checkout exitoso

**Formato de Respuesta:**
```json
{
  "ok": boolean,
  "productId"?: string,
  "reason"?: string,
  "message": string
}
```

**Respuesta de Éxito (`ok: true`):**
```json
{
  "ok": true,
  "productId": "uuid-del-producto-comprado",
  "message": "Purchase verified successfully"
}
```

**Respuestas de Error (`ok: false`):**

1. **Falta Session ID:**
```json
{
  "ok": false,
  "reason": "missing_session_id",
  "message": "Session ID is required"
}
```

2. **Sesión no encontrada:**
```json
{
  "ok": false,
  "reason": "session_not_found", 
  "message": "Payment session not found"
}
```

3. **Metadata faltante:**
```json
{
  "ok": false,
  "reason": "missing_metadata",
  "message": "Product information not found in payment session"
}
```

4. **Timeout de verificación:**
```json
{
  "ok": false,
  "reason": "timeout",
  "productId": "uuid-del-producto",
  "message": "Purchase verification timed out - webhook may still be processing"
}
```

**Comportamiento:**
- Recupera la sesión de Stripe usando el `session_id` proporcionado
- Extrae `productId` de `session.metadata.productId`
- Hace polling a la BD por registro de compra (máx 30 segundos, intervalos de 2 segundos)
- Retorna éxito cuando se encuentra el registro de compra en BD
- Retorna timeout si el webhook no ha creado el registro dentro de 30 segundos

**Uso en Flujo de Checkout:**
1. Usuario completa Stripe Checkout
2. Redirigido a `/checkout/success?session_id=...`
3. Frontend llama `/api/payments/verify?session_id=...`
4. Basado en respuesta, redirige a página de producto o muestra mensaje apropiado

### 3. Webhook de Stripe
**POST** `/api/stripe/webhook`

**Autenticación:** Verificación mediante firma de Stripe

### Esquema de Base de Datos (Actualizado 2025-08-11)

**Tabla: purchases**
```sql
CREATE TABLE purchases (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR NOT NULL REFERENCES users(id),
  product_id VARCHAR NOT NULL REFERENCES products(id),
  provider TEXT DEFAULT 'stripe', -- 'stripe', 'paypal', etc.
  provider_ref TEXT, -- session_id, payment_intent_id, etc.
  stripe_payment_intent_id TEXT, -- Legacy field for backward compatibility
  amount NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT purchases_user_product_unique UNIQUE (user_id, product_id)
);
```

**Eventos Manejados:**
- `checkout.session.completed` - Completar compra y otorgar acceso

**Proceso del Webhook:**
1. Verificar firma del webhook con `STRIPE_WEBHOOK_SECRET`
2. Extraer `userId` de `client_reference_id`
3. Extraer `productId` de `metadata.productId`
4. **UPSERT IDEMPOTENTE:** Usar `ON CONFLICT (user_id, product_id) DO NOTHING` para evitar duplicados
5. Registrar evento en auditoría (`auth_attempts` con type='payment_success')
6. Responder `200` siempre que el upsert sea exitoso

**Resultado del Test de Idempotencia (2025-08-11):**
✅ **DDL aplicado exitosamente:** Columnas `provider`, `provider_ref` agregadas
✅ **UNIQUE constraint creado:** `purchases_user_product_unique (user_id, product_id)`
✅ **Upsert confirmado:** 
   - Primera inserción: `id=012ea049...`, `provider_ref=cs_test_simulation_123`
   - Segunda inserción (idempotente): Mismo `id`, `provider_ref` actualizado a `cs_test_upsert_idempotent_456`
✅ **Compra test verificada:** Usuario `test@businnovalabs.com` → Producto `Analytics Dashboard SaaS` ($199.00)

### 3. Verificación de Pago
**GET** `/api/payments/verify?session_id=cs_test_...`

**Autenticación:** Requiere usuario logueado

**Propósito:** Verificar estado del pago para página de éxito

**Proceso:**
1. Verificar sesión de Stripe mediante `session_id`
2. Confirmar `payment_status === 'paid'`
3. Verificar que existe registro en `purchases`
4. Retornar información del producto y compra

**Respuestas:**
```json
// Pago procesado exitosamente
{
  "processed": true,
  "redirectTo": "/account/product/uuid",
  "product": { "title": "...", "shortDescription": "...", "price": "..." },
  "purchase": { "id": "...", "createdAt": "..." }
}

// Pago pendiente o webhook no procesado
{
  "processed": false,
  "message": "Purchase record not found, webhook may still be processing"
}
```

## Diagrama de Flujo de Checkout

```
1. Usuario en página de producto
   ↓
2. Click "Comprar Ahora" (requiere email verificado)
   ↓
3. POST /api/checkout/sessions
   ↓
4. Redirigir a Stripe Checkout
   ↓
5. Usuario completa pago
   ↓
6. Stripe dispara webhook → POST /api/stripe/webhook
   ↓
7. Sistema crea registro en purchases (idempotente)
   ↓
8. Usuario redirigido a /checkout/success?session_id=...
   ↓
9. Página verifica pago → GET /api/payments/verify
   ↓
10. Si procesado: mostrar éxito y enlace a producto
    Si pendiente: spinner y reintento hasta 30s
```

## Casos de Error y Manejo

### Error: "No se pudo inicializar el pago"
**Causas posibles:**
- Error de conexión con Stripe
- Producto no encontrado
- Usuario ya posee el producto
- Configuración incorrecta de Stripe

**Logs seguros:** Se registra el error sin exponer datos sensibles

### Error: Webhook fallido
**Manejo:**
- Stripe reintenta automáticamente webhooks fallidos
- Sistema es idempotente (upsert en purchases)
- Logs detallados en servidor para debugging

### Error: Verificación de pago lenta
**Manejo:**
- Página de éxito implementa reintento exponencial
- Timeout máximo de 30 segundos
- Fallback a dashboard si verificación falla

## Seguridad

### Verificación de Webhooks
- Todos los webhooks verifican firma usando `STRIPE_WEBHOOK_SECRET`
- Rechazo automático de webhooks con firma inválida

### Prevención de Duplicados
- Constraint único en `purchases(user_id, product_id)`
- Upsert idempotente en webhook handler

### Validación de Acceso
- Verificación de compra antes de acceder a assets privados
- Middleware `requireVerifiedEmailForCheckout` en rutas de pago

## Testing

### Tarjeta de Prueba Stripe
```
Número: 4242 4242 4242 4242
Vencimiento: Cualquier fecha futura
CVC: Cualquier 3 dígitos
```

### URL del Webhook para Stripe Dashboard
```
https://workspace-bustosalmeria.replit.dev/api/stripe/webhook
```

**Eventos requeridos:**
- `checkout.session.completed`