---
name: application-security
description: >-
  Audits and enforces backend security: HMAC signature validation for webhooks,
  JWT authentication, role-based access control, sensitive data protection, and OWASP Top 10 mitigation.
---

# Application Security Standards

## Propósito
Blindar la plataforma contra vectores de ataque comunes en e-commerce y suscripciones, protegiendo credenciales de usuarios, endpoints sensibles, firmas criptográficas de pasarelas de pago y datos personales.

## Cuándo Utilizar Este Skill
- Al crear o modificar endpoints de autenticación, webhooks o administración.
- Al manejar datos sensibles (PII, direcciones físicas, tokens de pago).
- Al auditar dependencias y configuraciones de seguridad HTTP (Helmet, CORS, Rate Limit).

## Pasos Concretos de Ejecución
1. **Validación Criptográfica de Webhooks:**
   - Para webhooks de Treli o Mercado Pago, verificar el header de firma HMAC-SHA256 con el secret compartido antes de procesar el body:
     ```typescript
     const calculatedSignature = crypto
       .createHmac('sha256', secret)
       .update(rawBody)
       .digest('hex');
     if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(calculatedSignature))) {
       throw new UnauthorizedException('Firma de webhook inválida');
     }
     ```
2. **Autenticación y Autorización:**
   - JWT con tiempo de expiración corto (e.g. 15 minutos) y refresh tokens rotativos almacenados con hash en BD.
   - Guards de roles (`RolesGuard`) y decoradores para endpoints de administración o bodega (`@Roles('ADMIN', 'WAREHOUSE')`).
3. **Protección de Datos Personales y Contraseñas:**
   - Hash de contraseñas con Argon2id o Bcrypt (mínimo 12 rondas de salt).
   - Ocultar campos sensibles en logs (enmascaramiento de correos, direcciones y tokens).
4. **Hardening de Cabeceras y Rate Limiting:**
   - Integrar `helmet` para cabeceras HTTP de seguridad.
   - Configurar `@nestjs/throttler` en endpoints públicos de login, registro y checkout para prevenir fuerza bruta.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Commitear archivos `.env` con credenciales reales al repositorio.
- Prohibido usar `==` o `===` para comparar firmas criptográficas; siempre usar `crypto.timingSafeEqual` para prevenir ataques de temporización (timing attacks).
- Nunca registrar en logs el payload completo de pagos si contiene datos de tarjetas o tokens sensibles.

## Checklist de Calidad
- [ ] Validación de webhook utiliza `timingSafeEqual`.
- [ ] Rate limiting activo en rutas de autenticación y checkout.
- [ ] Variables de entorno validadas al iniciar la app con esquema estricto.
- [ ] No existen vulnerabilidades críticas en `npm audit`.

## Criterios Verificables de Finalización
- Pruebas de seguridad que verifiquen el rechazo con HTTP 401/403 ante firmas de webhook alteradas o tokens expirados.
