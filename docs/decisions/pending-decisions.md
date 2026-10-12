# Registro de Decisiones Pendientes (Pending Decisions Log)

Este documento registra los supuestos comerciales, interrogantes técnicas y decisiones que requieren confirmación formal por parte del Product Owner, Stakeholders o el equipo de arquitectura antes o durante el desarrollo de la plataforma de suscripciones.

---

## 1. Decisiones Comerciales Pendientes

| ID | Área | Descripción de la Decisión | Opciones en Evaluación | Impacto en el Sistema | Estado | Asignado A |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **DEC-01** | **Cobros / Dunning** | Política de reintentos ante cobros fallidos recurrentes. | **A:** 3 reintentos en 7 días (días 1, 3 y 7), luego suspender suscripción.<br>**B:** 4 reintentos en 14 días y gracia antes de pausar despacho. | Afecta el cron de cobros automáticos, eventos de suspensión y retención en bodega. | `PENDIENTE` | Business Analyst / Product Owner |
| **DEC-02** | **Fulfillment / Corte** | Hora y fecha límite mensual para entrar en el despacho del mes en curso. | **A:** Día 20 de cada mes a las 23:59:59 UTC.<br>**B:** Día 25 a las 23:59:59 hora local (Colombia/México). | Determina la lógica del servicio `FulfillmentCutoffService` y asignación de primer mes. | `PENDIENTE` | Business Analyst / Logística |
| **DEC-03** | **Cancelaciones** | Política de reembolso ante cancelación inmediata post-cobro. | **A:** Cobro realizado no tiene reembolso; se despacha la caja del mes y cesan cobros futuros.<br>**B:** Permitir reembolso automático si se cancela dentro de las primeras 24 horas y el pedido aún no entra en empaque. | Afecta el caso de uso `CancelSubscriptionUseCase` y flujo de reversiones en pasarelas. | `PENDIENTE` | Business Analyst / Legal |
| **DEC-04** | **Calendario de Cajas** | Confirmación del rango temporal del calendario maestro. | **A:** Octubre 2026 hasta Diciembre 2100 con generación anticipada por períodos.<br>**B:** Generación dinámica on-demand con ventana rodante de 12 meses futuros. | Estructura de tabla `monthly_periods` y queries de consulta de calendario. | `PENDIENTE` | Software Architect / Business Analyst |
| **DEC-05** | **Transportadoras** | Selección del primer operador logístico para integración. | **A:** Coordinadora / Servientrega (Colombia).<br>**B:** 99Minutos / Estafeta / Skydropx (México/Latam).<br>**C:** Adaptador genérico simulado (Mock Waybill Carrier) para fase 1. | Especificación del adaptador `ShippingCarrierAdapter`. | `PENDIENTE` | Tech Lead / Logística |

---

## 2. Decisiones de Arquitectura Pendientes (ADR Pipeline)

| ID | Título de la Decisión Técnica | Contexto | Alternativas | Recomendación Inicial | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ADR-01** | Selección de ORM / Acceso a Datos | Acceso a PostgreSQL garantizando respeto a arquitectura hexagonal y migraciones robustas. | **A:** TypeORM con DataMapper y Repositorios desacoplados.<br>**B:** Prisma con adapters manuales.<br>**C:** Kysely / pg-promise puro con SQL tipado. | **TypeORM o Kysely:** TypeORM por amplia integración en NestJS, manteniendo mapeo estricto a clases de dominio puras. | `PROPUESTO` |
| **ADR-02** | Motor de Colas Asíncronas para Webhooks y Cobros | Procesamiento en segundo plano de webhooks de pago y reintentos. | **A:** BullMQ (Redis).<br>**B:** PostgreSQL Queue (Transactional Outbox con `pg-boss` o `SKIP LOCKED`). | **BullMQ / Redis:** Permite alta concurrencia y reintentos distribuidos con rate limiting por pasarela. | `PROPUESTO` |
| **ADR-03** | Estrategia de Versionado de Encuestas Dinámicas | Modelo de almacenamiento para preguntas dinámicas y respuestas históricas inmutables. | **A:** Esquema relacional con `survey_versions`, `questions` y `survey_responses`.<br>**B:** Documentos JSONB versionados dentro de `subscriptions`. | **Esquema Relacional (A):** Garantiza integridad referencial, queries analíticas estructuradas y evita mutabilidad accidental. | `PROPUESTO` |

---

## 3. Protocolo para Resolver Decisiones
1. El `@business-analyst` o el rol solicitante formula la pregunta con contexto y opciones cuantificadas.
2. Se evalúa el impacto técnico con el `@software-architect` y el `@database-engineer`.
3. El usuario o Product Owner aprueba la opción elegida.
4. El `@project-orchestrator` actualiza este archivo cambiando el estado a `RESUELTO`, registrando la fecha y creando el ADR formal correspondiente si aplica.
