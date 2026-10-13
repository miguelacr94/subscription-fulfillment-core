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
| **TSK-003** | Configurar sistema de migraciones con TypeORM / script SQL reversible. | `@database-engineer` | `database-migrations`, `postgres-data-modeling` | Comandos `migration:run` y `migration:revert` funcionando de forma determinista. | `[IN_PROGRESS]` |
| **TSK-004** | Implementar middleware de Correlation ID y filtro global de excepciones. | `@backend-engineer` | `observability-operations`, `api-contracts` | Todas las respuestas HTTP y logs incluyen `x-correlation-id`. Respuestas de error estandarizadas RFC 7807. | `[DONE]` |

---

## Épica 1: Clientes, Autenticación y Encuestas Dinámicas

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-101** | Diseñar esquema y dominio para `customers`, `survey_versions`, `questions` y `survey_responses`. | `@database-engineer` / `@backend-engineer` | `postgres-data-modeling`, `analytics-data-quality`, `hexagonal-architecture` | Clases de dominio puras, snapshot inmutable en SurveyResponse e interfaces de persistencia. | `[DONE]` |
| **TSK-102** | Implementar agregados de dominio y casos de uso de registro y autenticación (JWT). | `@backend-engineer` | `hexagonal-architecture`, `application-security` | Passwords hasheadas con Argon2id, tokens con expiración y refresh tokens rotativos. | `[IN_PROGRESS]` |
| **TSK-103** | Implementar caso de uso para responder encuesta versionada sin alterar respuestas pasadas. | `@data-analytics-specialist` | `analytics-data-quality`, `api-contracts` | Respuestas vinculadas al ID de versión exacto. Tests verifican que nuevas versiones no mutan las existentes. | `[DONE]` |

---

## Épica 2: Suscripciones, Planes y Pagos Recurrentes

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-201** | Modelar el agregado `Subscription` y su máquina de estados en el dominio. | `@subscriptions-fulfillment-specialist` | `subscription-domain`, `hexagonal-architecture` | Estados `PENDING`, `ACTIVE`, `PAUSED`, `CANCELLED` probados con tests unitarios sin dependencias de NestJS. | `[DONE]` |
| **TSK-202** | Definir el puerto `PaymentGatewayPort` e implementar adaptadores para Treli y Mercado Pago. | `@payment-integration-specialist` | `payment-integrations`, `hexagonal-architecture` | Adaptadores traducen contratos sin filtrar tipos de pasarelas al dominio. Tests con mocks de respuestas HTTP. | `[IN_PROGRESS]` |
| **TSK-203** | Implementar controlador y caso de uso de webhooks de pago con verificación HMAC e idempotencia estricta. | `@payment-integration-specialist` | `payment-integrations`, `application-security` | Webhook duplicado retorna HTTP 200 sin procesar cobro repetido. Firma criptográfica validada con `timingSafeEqual`. | `[DONE]` |
| **TSK-204** | Prueba de concurrencia de pagos y webhooks duplicados. | `@qa-test-engineer` | `testing-strategy` | Suite automatizada ejecutando peticiones duplicadas con el mismo webhook ID; exactamente 1 procesada. | `[DONE]` |

---

## Épica 3: Calendario de Cajas Mensuales y Despachos (Fulfillment)

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-301** | Diseñar esquema de `monthly_periods` y constraint único en `fulfillment_orders`. | `@database-engineer` | `postgres-data-modeling`, `database-migrations` | `CONSTRAINT uq_fulfillment_subscription_period UNIQUE (subscription_id, period_id)` verificado en PostgreSQL. | `[TODO]` |
| **TSK-302** | Implementar caso de uso transaccional `AllocateMonthlyBoxUseCase`. | `@subscriptions-fulfillment-specialist` | `fulfillment-domain`, `subscription-domain` | Bloqueo o transacción serializable previene dos cajas para la misma suscripción en el mismo mes. | `[DONE]` |
| **TSK-303** | Diseñar e implementar el adaptador de transportadoras `ShippingCarrierPort`. | `@subscriptions-fulfillment-specialist` | `shipping-integrations` | Generación de número de guía, formato de dirección y mapeo de estados logísticos. | `[TODO]` |
| **TSK-304** | Pruebas de borde para múltiples suscripciones por cliente y cancelaciones. | `@qa-test-engineer` | `testing-strategy` | Verificación de que cancelar suscripción futura no cancela despachos pagados y que un cliente con 2 cajas recibe ambas. | `[TODO]` |

---

## Épica 4: Analítica Comercial, Observabilidad y Hardening Final

| ID | Tarea | Agente Asignado | Skills Requeridas | Criterios de Aceptación | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TSK-401** | Implementar endpoints analíticos para MRR, Churn mensual y preferencias. | `@data-analytics-specialist` | `analytics-data-quality`, `postgres-data-modeling` | Consultas optimizadas con vistas materializadas o réplica sin bloquear tablas operacionales. | `[TODO]` |
| **TSK-402** | Configurar sondas de salud `/health` y logging estructurado en formato JSON. | `@devops-sre-engineer` | `observability-operations` | Endpoint responde status de PostgreSQL y métricas del runtime de Node.js. | `[TODO]` |
| **TSK-403** | Auditoría de seguridad OWASP y revisión general de código. | `@security-engineer` / `@code-reviewer` | `application-security`, `code-review` | Cero vulnerabilidades críticas, cero `any` en TypeScript, 100% de límites hexagonales intactos. | `[TODO]` |
