# Backlog de Tareas Técnicas del Proyecto Procode

Este backlog contiene las tareas desglosadas por épicas y asignadas a los agentes correspondientes, sirviendo como tablero de seguimiento operativo coordinado por el `@project-orchestrator`.

---

## Estado de las Tareas
- `[TODO]`: Pendiente de inicio.
- `[IN_PROGRESS]`: En desarrollo activo.
- `[BLOCKED]`: Bloqueada por dependencia o decisión pendiente.
- `[IN_REVIEW]`: En revisión por QA / Revisor de Código.
- `[DONE]`: Validada, probada y completada.

---

## Épica 0: Setup, Arquitectura Hexagonal y Contenedores

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-001** | Inicializar proyecto NestJS con TypeScript strict y estructura hexagonal base. | `@backend-engineer` | `nestjs-module-design`, `typescript-quality`, `hexagonal-architecture` | `tsconfig.json` con `strict: true`, directorios `core/` y estructura hexagonal compilable. | `[DONE]` |
| **TSK-002** | Configurar Docker Compose para PostgreSQL 16 y variables de entorno tipadas. | `@devops-sre-engineer` | `observability-operations` | Contenedor PostgreSQL levantando en puerto configurable, script de healthcheck y validación con `@nestjs/config`. | `[DONE]` |
| **TSK-003** | Configurar sistema de migraciones con TypeORM / script SQL reversible. | `@database-engineer` | `database-migrations`, `postgres-data-modeling` | Comandos `migration:run` y script inicial `001_initial_schema.sql` con constraint uq_fulfillment_subscription_period. | `[DONE]` |
| **TSK-004** | Implementar middleware de Correlation ID y filtro global de excepciones. | `@backend-engineer` | `observability-operations`, `api-contracts` | Todas las respuestas HTTP y logs incluyen `x-correlation-id`. Respuestas de error estandarizadas RFC 7807. | `[DONE]` |

---

## Épica 1: Clientes, Autenticación y Encuestas Dinámicas

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-101** | Diseñar esquema y dominio para `customers`, `survey_versions`, `questions` y `survey_responses`. | `@database-engineer` / `@backend-engineer` | `postgres-data-modeling`, `analytics-data-quality`, `hexagonal-architecture` | Clases de dominio puras, snapshot inmutable en SurveyResponse e interfaces de persistencia. | `[DONE]` |
| **TSK-102** | Implementar agregados de dominio y casos de uso de registro y autenticación (JWT) con 3 roles. | `@backend-engineer` | `hexagonal-architecture`, `application-security` | Roles USER, ADMIN, SUPERADMIN, Guards de autorización, servicio JWT HS256 determinista. | `[DONE]` |
| **TSK-103** | Implementar caso de uso para responder encuesta versionada sin alterar respuestas pasadas. | `@data-analytics-specialist` | `analytics-data-quality`, `api-contracts` | Respuestas vinculadas al ID de versión exacto. Tests verifican que nuevas versiones no mutan las existentes. | `[DONE]` |

---

## Épica 2: Suscripciones, Planes y Pagos Recurrentes

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-201** | Modelar el agregado `Subscription` y su máquina de estados en el dominio. | `@subscriptions-fulfillment-specialist` | `subscription-domain`, `hexagonal-architecture` | Estados `PENDING`, `ACTIVE`, `PAUSED`, `CANCELLED` probados con tests unitarios sin dependencias de NestJS. | `[DONE]` |
| **TSK-202** | Definir el puerto `PaymentGatewayPort`, colas RabbitMQ y catálogo de planes. | `@payment-integration-specialist` | `payment-integrations`, `hexagonal-architecture` | Checkout asíncrono HTTP 202, encolamiento a `payments.charge.requested`, consumidor y renovaciones con dunning. | `[DONE]` |
| **TSK-203** | Implementar controlador y caso de uso de webhooks de pago con verificación HMAC e idempotencia estricta. | `@payment-integration-specialist` | `payment-integrations`, `application-security` | Webhook duplicado retorna HTTP 200 sin procesar cobro repetido. Firma criptográfica validada con `timingSafeEqual`. | `[DONE]` |
| **TSK-204** | Prueba de concurrencia de pagos y webhooks duplicados. | `@qa-test-engineer` | `testing-strategy` | Suite automatizada ejecutando peticiones duplicadas con el mismo webhook ID; exactamente 1 procesada. | `[DONE]` |

---

## Épica 3: Calendario de Cajas Mensuales y Despachos (Fulfillment)

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-301** | Diseñar esquema de `monthly_periods` y constraint único en `fulfillment_orders`. | `@database-engineer` | `postgres-data-modeling`, `database-migrations` | `CONSTRAINT uq_fulfillment_subscription_period UNIQUE (subscription_id, period_id)` verificado en migración SQL. | `[DONE]` |
| **TSK-302** | Implementar caso de uso transaccional `AllocateMonthlyBoxUseCase` y consumidor de eventos de pago. | `@subscriptions-fulfillment-specialist` | `fulfillment-domain`, `subscription-domain` | Asignación automática de 1, 3 o 12 cajas tras pago confirmado con respeto de fecha de corte. | `[DONE]` |
| **TSK-303** | Diseñar e implementar el adaptador de transportadoras `ShippingCarrierPort` y operaciones de bodega. | `@subscriptions-fulfillment-specialist` | `shipping-integrations` | Manifiesto con respuestas de encuestas, corte mensual batch, despacho masivo con guías e incidentes (RETURNED). | `[DONE]` |
| **TSK-304** | Pruebas de borde para múltiples suscripciones por cliente, ciclo de vida (pause/resume/cancel) y bodega. | `@qa-test-engineer` | `testing-strategy` | Suite E2E completa validando autoservicio de clientes y ciclo logístico de bodega. | `[DONE]` |

---

## Épica 4: Analítica Comercial, Observabilidad y Hardening Final

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-401** | Implementar endpoints analíticos para MRR, Churn mensual y preferencias. | `@data-analytics-specialist` | `analytics-data-quality`, `postgres-data-modeling` | Consultas optimizadas con vistas materializadas o réplica sin bloquear tablas operacionales. | `[TODO]` |
| **TSK-402** | Configurar sondas de salud `/health` y logging estructurado en formato JSON. | `@devops-sre-engineer` | `observability-operations` | Endpoint responde status de PostgreSQL y métricas del runtime de Node.js. | `[TODO]` |
| **TSK-403** | Auditoría de seguridad OWASP y revisión general de código. | `@security-engineer` / `@code-reviewer` | `application-security`, `code-review` | Cero vulnerabilidades críticas, cero `any` en TypeScript, 100% de límites hexagonales intactos. | `[TODO]` |
