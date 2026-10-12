---
name: observability-operations
description: >-
  Configures structured JSON logging with correlation IDs, health checks with Terminus,
  business metrics, and operational monitoring for SRE/DevOps.
---

# Observability & Operations

## Propósito
Dotar a la plataforma de observabilidad completa en tiempo de ejecución (logs estructurados, trazabilidad distribuida mediante correlation IDs, métricas de negocio y sondas de salud), facilitando el diagnóstico y mantenimiento por parte de DevOps y SRE.

## Cuándo Utilizar Este Skill
- Al instrumentar logging en casos de uso y adaptadores de infraestructura.
- Al configurar endpoints de salud (`/health`, `/health/readiness`, `/health/liveness`).
- Al diseñar alertas y recolección de métricas operacionales (e.g. tasa de éxito de pagos, despachos creados por hora).

## Pasos Concretos de Ejecución
1. **Middleware de Correlation ID (`x-correlation-id`):**
   - Interceptar cada petición entrante y asignar un UUID como `correlationId`.
   - Propagar el correlation ID en el contexto asíncrono (`AsyncLocalStorage`) para que todos los logs de esa transacción lo incluyan.
2. **Logging Estructurado en Formato JSON:**
   - Usar un logger como Pino o Winston formateado en JSON:
     ```json
     {"level":"info","timestamp":"2026-10-12T15:00:00.000Z","correlationId":"uuid-123","module":"subscriptions","action":"renew","subscriptionId":"sub-456","message":"Suscripción renovada exitosamente"}
     ```
3. **Health Checks con `@nestjs/terminus`:**
   - Crear un `HealthController` con chequeos para:
     - Conexión a PostgreSQL (`TypeOrmHealthIndicator` / `PrismaHealthIndicator`).
     - Uso de memoria y disco.
4. **Métricas Clave de Negocio y Sistema:**
   - Contador de webhooks procesados (éxito vs error).
   - Duración de consultas y llamadas a pasarelas de pago.

## Restricciones y Errores a Evitar
- No utilizar `console.log()` en código de producción; emplear la abstracción de Logger de NestJS o Winston.
- Evitar registrar datos sensibles o payloads masivos en niveles de log `INFO` o `WARN`.

## Checklist de Calidad
- [ ] Todas las solicitudes HTTP incluyen o generan un `x-correlation-id`.
- [ ] Endpoint `/health` responde con status 200 cuando PostgreSQL está operativo.
- [ ] Logs emitidos en formato JSON apto para ingesta en ELK, Datadog o CloudWatch.

## Criterios Verificables de Finalización
- Petición a `GET /health` responde con estado `ok` y métricas de base de datos saludables.
- Trazas de logs correlacionadas visibles en consola al ejecutar pruebas E2E.
