# Roadmap Maestro de Implementación - Plataforma Procode

Este roadmap define las fases de ejecución secuenciales para el desarrollo de la plataforma backend de suscripciones de cajitas mensuales, estructurado como un monolito modular con arquitectura hexagonal en NestJS + PostgreSQL + Docker.

---

## Visión General de Fases

```mermaid
gantt
    title Roadmap de Desarrollo Procode
    dateFormat  YYYY-MM-DD
    section Fase 0: Setup y Fundamentos
    Configuración Entorno, Docker y NestJS :done, f0_1, 2026-10-12, 2026-10-14
    Arquitectura Base y Módulos Core       :active, f0_2, 2026-10-14, 2026-10-17
    section Fase 1: Identidad y Encuestas
    Usuarios, Auth JWT y Encuestas Dinámicas : f1_1, 2026-10-17, 2026-10-24
    section Fase 2: Suscripciones y Pagos
    Planes, Checkout y Pasarelas (Treli/MP)  : f2_1, 2026-10-24, 2026-11-05
    Webhooks e Idempotencia Transaccional    : f2_2, 2026-11-05, 2026-11-12
    section Fase 3: Calendario y Fulfillment
    Calendario Mensual y Asignación Cajas    : f3_1, 2026-11-12, 2026-11-20
    Transportadoras y Despachos Físicos      : f3_2, 2026-11-20, 2026-11-28
    section Fase 4: Analítica y Hardening
    Métricas Comerciales y Reportes          : f4_1, 2026-11-28, 2026-12-05
    Pruebas E2E, Auditoría y CI/CD Final     : f4_2, 2026-12-05, 2026-12-12
```

---

## Detalle de Fases de Ejecución

### Fase 0: Fundamentos de Arquitectura e Infraestructura Base
- **Objetivo:** Establecer el esqueleto del monolito modular con TypeScript en strict mode, Docker para PostgreSQL y base de pruebas.
- **Entregables:**
  - Inicialización limpia de NestJS con TypeScript strict y path mapping (`@core/*`, `@modules/*`).
  - Configuración de `docker-compose.yml` (PostgreSQL 16 + variables de entorno).
  - Módulo `Core` (filtros globales de excepciones, interceptor de correlation ID, middleware de logger).
  - Framework de migraciones de base de datos y scripts de verificación.
- **Agentes Clave:** `@devops-sre-engineer`, `@software-architect`, `@database-engineer`.

---

### Fase 1: Módulo de Usuarios, Seguridad y Encuestas Dinámicas Versionadas
- **Objetivo:** Registro de clientes, autenticación y configuración del cuestionario dinámico de preferencias iniciales.
- **Entregables:**
  - Módulo `Users / Customers`: registro, login, hashing seguro de contraseñas con Argon2id, JWT.
  - Módulo `Surveys`: esquema versionado de preguntas, validación de respuestas y persistencia inmutable histórica.
  - Endpoints REST `/api/v1/customers` y `/api/v1/surveys/active`.
- **Agentes Clave:** `@backend-engineer`, `@security-engineer`, `@data-analytics-specialist`.

---

### Fase 2: Módulo de Planes, Checkout y Pagos Recurrentes (Treli / Mercado Pago)
- **Objetivo:** Contratación de planes, cobros y procesamiento asíncrono de webhooks con idempotencia garantizada.
- **Entregables:**
  - Módulo `Subscriptions`: creación de suscripciones vinculadas al cliente, máquina de estados.
  - Módulo `Payments`: puerto `PaymentGatewayPort`, adaptadores secundarios para Treli y Mercado Pago.
  - Manejo de webhooks: verificación de firma HMAC con `timingSafeEqual`, tabla de idempotencia `idempotency_keys`.
  - Pruebas de integración de webhooks duplicados y cobros concurrentes.
- **Agentes Clave:** `@payment-integration-specialist`, `@subscriptions-fulfillment-specialist`, `@qa-test-engineer`.

---

### Fase 3: Calendario Mensual de Cajas y Módulo de Fulfillment / Despacho
- **Objetivo:** Asignación transaccional de cajas mensuales por suscripción y preparación de envíos con transportadoras.
- **Entregables:**
  - Módulo `Fulfillment`: tabla `monthly_periods`, tabla `fulfillment_orders` con constraint único `(subscription_id, period_id)`.
  - Caso de uso `AllocateMonthlyBoxUseCase` con transaccionalidad estricta y protección contra condiciones de carrera.
  - Integración de transportadoras (`ShippingCarrierPort` y adaptadores).
  - Estados de despacho (`SCHEDULED`, `IN_PREPARATION`, `DISPATCHED`, `DELIVERED`).
- **Agentes Clave:** `@subscriptions-fulfillment-specialist`, `@database-engineer`, `@qa-test-engineer`.

---

### Fase 4: Analítica Comercial, Observabilidad, Seguridad y Certificación
- **Objetivo:** Métricas de conversión, retención/churn, observabilidad completa y verificación pre-lanzamiento.
- **Entregables:**
  - Vistas y endpoints analíticos (MRR, Churn rate, popularidad de preferencias de encuestas).
  - Health checks `/health` con `@nestjs/terminus` y métricas Prometheus.
  - Pipeline de CI/CD (GitHub Actions / GitLab CI) con linters, build y suites de tests.
  - Auditoría de seguridad OWASP y revisión final por `@code-reviewer`.
- **Agentes Clave:** `@data-analytics-specialist`, `@security-engineer`, `@devops-sre-engineer`, `@code-reviewer`.
