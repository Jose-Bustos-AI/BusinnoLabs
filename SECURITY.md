# Política de Seguridad - Businnovalabs

## 🔒 Configuración de Sesiones Seguras

### Variables de Entorno Obligatorias

La aplicación **NO ARRANCARÁ** sin las siguientes variables de entorno:

- **SESSION_SECRET**: Cadena aleatoria de al menos 32 caracteres para firmar cookies de sesión
- **DATABASE_URL**: URL de conexión a PostgreSQL
- **STRIPE_SECRET_KEY**: Clave secreta de Stripe para pagos

### Configuración de Cookies

Las cookies de sesión están configuradas con los siguientes parámetros de seguridad:

```javascript
cookie: { 
  httpOnly: true,        // Previene acceso desde JavaScript client-side
  secure: NODE_ENV === 'production', // HTTPS obligatorio en producción
  sameSite: 'strict',    // Protección contra CSRF
  maxAge: 24 * 60 * 60 * 1000 // Expiración en 24 horas
}
```

#### Explicación de Configuraciones:

- **httpOnly: true**: Las cookies no pueden ser accedidas por JavaScript del lado del cliente, previniendo ataques XSS
- **secure: true (en producción)**: Las cookies solo se envían por conexiones HTTPS
- **sameSite: 'strict'**: Las cookies solo se envían en requests del mismo sitio, protegiendo contra CSRF
- **maxAge**: Las sesiones expiran automáticamente después de 24 horas

## 🛡️ Medidas de Seguridad Implementadas

### Autenticación
- ✅ Passwords hasheados con bcrypt (10 salt rounds)
- ✅ Validación de entrada con esquemas Zod
- ✅ Sesiones seguras con cookies httpOnly
- ✅ Middleware de autenticación para rutas protegidas

### Autorización
- ✅ Sistema de roles básico (user/admin)
- ✅ Middleware de autorización para rutas admin
- ✅ Validación de permisos en cada endpoint protegido

### Base de Datos
- ✅ Conexión a PostgreSQL con variables de entorno
- ✅ Esquemas de validación para todas las operaciones
- ✅ Referencias de integridad entre tablas

### Sesiones Persistentes
- ✅ **Almacenamiento en PostgreSQL**: Sesiones se guardan en tabla `session` 
- ✅ **TTL automático**: Sesiones expiran automáticamente después de 24 horas
- ✅ **Persistencia tras reinicio**: Las sesiones sobreviven reinicios del servidor
- ✅ **Limpieza automática**: `connect-pg-simple` elimina sesiones expiradas
- ✅ **Índice de rendimiento**: Índice en columna `expire` para consultas rápidas

### Rate Limiting y Protección Anti-Fuerza Bruta
- ✅ **Rate limiting global**: 100 requests/15min por IP en todas las rutas `/api/*`
- ✅ **Rate limiting auth específico**: 10 requests/min por IP en endpoints de autenticación
- ✅ **Slowdown progresivo**: +500ms de retraso por intento después del 5º en 15min (máx 5s)
- ✅ **Bloqueo temporal por email**: ≥10 intentos fallidos en 30min → bloqueo 15min
- ✅ **Auditoría completa**: Tabla `auth_attempts` registra todos los intentos de auth
- ✅ **Mensajes genéricos**: No se revela si el email existe (misma respuesta para todos los errores)

## ⚠️ Limitaciones de Seguridad Conocidas

### Críticas (Para resolver antes de producción)
- ✅ **Rate limiting implementado**: Protección completa contra ataques de fuerza bruta
- ❌ **Sin verificación de email**: Cuentas con emails no verificados  
- ❌ **Sin recuperación de contraseña**: Los usuarios no pueden recuperar acceso

### Moderadas
- ❌ **Roles hardcodeados**: Sistema no escalable para múltiples admins
- ❌ **Sin políticas de contraseña**: Acepta contraseñas débiles
- ❌ **Logs sensibles**: Posible exposición de datos sensibles en logs

## 🔧 Configuración de Desarrollo vs Producción

### Desarrollo
- Cookies `secure: false` (permite HTTP)
- Logs detallados habilitados
- Validaciones relajadas para testing

### Producción
- Cookies `secure: true` (requiere HTTPS)
- Logs minimizados
- Todas las validaciones estrictas activas

## 📋 Checklist de Despliegue Seguro

Antes del despliegue, verificar:

- [ ] SESSION_SECRET configurado con valor seguro
- [ ] DATABASE_URL apunta a base de datos de producción
- [ ] STRIPE_SECRET_KEY configurado para producción
- [ ] NODE_ENV=production
- [ ] HTTPS configurado en el servidor
- [ ] Certificados SSL válidos
- [ ] Firewall configurado correctamente
- [ ] Logs de seguridad monitoreados

## 🚨 Reporte de Vulnerabilidades

Si encuentras una vulnerabilidad de seguridad:

1. **NO** la publiques públicamente
2. Contacta al equipo de desarrollo directamente
3. Proporciona detalles técnicos del problema
4. Permite tiempo razonable para la corrección

## 📊 Monitoreo de Seguridad

### Eventos a Monitorear
- Intentos de login fallidos repetidos
- Creación masiva de cuentas desde misma IP
- Accesos a rutas admin no autorizados
- Errores de validación de sesión
- Conexiones de base de datos fallidas

## 📝 Configuración de Rate Limiting

### Límites Implementados
```javascript
// Rate limiting global para todas las rutas API
windowMs: 15 * 60 * 1000, // 15 minutos
max: 100, // 100 requests por IP por ventana

// Rate limiting específico para autenticación  
windowMs: 1 * 60 * 1000, // 1 minuto
max: 10, // 10 requests por IP por ventana

// Slowdown progresivo en login
windowMs: 15 * 60 * 1000, // 15 minutos
delayAfter: 5, // Sin retraso hasta el 5º intento
delayMs: 500, // +500ms por intento adicional
maxDelayMs: 5000 // Máximo 5 segundos de retraso
```

### Bloqueo Temporal por Email
- **Umbral**: 10 intentos fallidos en 30 minutos
- **Duración**: 15 minutos de bloqueo
- **Detección**: Ausencia de login exitoso en los últimos 15 minutos
- **Respuesta**: Mensaje genérico "Invalid credentials"

### Auditoría de Intentos
Todos los intentos de autenticación se registran en `auth_attempts`:
- Email del intento (exitoso o fallido)
- IP de origen
- Resultado (success: boolean)
- Timestamp con zona horaria

## 📝 Esquema de Base de Datos

### DDL de la Tabla `session`
```sql
CREATE TABLE IF NOT EXISTS session (
  sid VARCHAR PRIMARY KEY,              -- Session ID (clave primaria)
  sess JSON NOT NULL,                   -- Datos de sesión en formato JSON
  expire TIMESTAMP WITH TIME ZONE NOT NULL  -- Timestamp de expiración con zona horaria
);

-- Índice para mejorar rendimiento de consultas de limpieza
CREATE INDEX IF NOT EXISTS IDX_session_expire ON session(expire);
```

### DDL de la Tabla `auth_attempts`
```sql
CREATE TABLE IF NOT EXISTS auth_attempts (
  id VARCHAR PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR NOT NULL,              -- Email del intento de login/registro
  ip VARCHAR NOT NULL,                 -- IP de origen del intento
  success BOOLEAN DEFAULT false NOT NULL, -- Si el intento fue exitoso
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Índices para consultas de bloqueo y auditoría
CREATE INDEX IF NOT EXISTS idx_auth_attempts_email_created ON auth_attempts(email, created_at);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_ip_created ON auth_attempts(ip, created_at);
```

### Configuración del Store
```javascript
new PgStore({
  conString: process.env.DATABASE_URL,
  tableName: 'session',
  ttl: 24 * 60 * 60, // 24 horas en segundos
})
```

### Funcionamiento
- **Creación**: Al hacer login/registro, se crea automáticamente una fila en `session`
- **Persistencia**: Las sesiones sobreviven reinicios del servidor
- **Expiración**: `connect-pg-simple` elimina automáticamente sesiones expiradas
- **Rendimiento**: Índice en `expire` optimiza las operaciones de limpieza

---

**Última actualización:** 10 de Agosto, 2025  
**Próxima revisión:** Tras implementar mejoras críticas