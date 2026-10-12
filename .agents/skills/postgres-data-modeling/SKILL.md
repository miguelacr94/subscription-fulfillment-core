---
name: postgres-data-modeling
description: >-
  Designs PostgreSQL relational schemas, composite uniqueness constraints, indexing,
  concurrency control, and transactional boundaries for subscription platforms.
---

# PostgreSQL Data Modeling

## Propósito
Diseñar esquemas relacionales sólidos, normalizados y eficientes en PostgreSQL para el negocio de suscripciones de cajitas, asegurando integridad referencial, transacciones concurrentes seguras y prevención de duplicados a nivel de motor de base de datos.

## Cuándo Utilizar Este Skill
- Al diseñar nuevas tablas o entidades de persistencia (`Customer`, `Subscription`, `FulfillmentOrder`, `PaymentOrder`, `MonthlyPeriod`, `Survey`).
- Al agregar restricciones de unicidad, índices compuestos o claves foráneas.
- Al optimizar consultas para evitar table scans en tablas de alto volumen.

## Pasos Concretos de Ejecución
1. **Identificar Entidades y Relaciones Clave:**
   - `customers`: ID, email (unique), nombre, fecha de registro.
   - `subscriptions`: ID, customer_id (FK), plan_id, status, current_period_id, interval.
   - `monthly_periods`: ID, year, month (ej: 2026-11), cutoff_date, delivery_window_start, delivery_window_end.
   - `fulfillment_orders` (Despachos): ID, subscription_id (FK), period_id (FK), status, tracking_code.
   - `payment_orders`: ID, subscription_id (FK), provider (Treli/MP), external_id, status, amount, currency.
   - `idempotency_keys`: key, scope, response_payload, created_at, expires_at.
2. **Definir Restricciones de Integridad Estrictas:**
   - Restricción obligatoria de unicidad en despachos por suscripción y período:
     ```sql
     ALTER TABLE fulfillment_orders
     ADD CONSTRAINT uq_fulfillment_subscription_period
     UNIQUE (subscription_id, period_id);
     ```
   - Claves foráneas con `ON DELETE RESTRICT` para evitar eliminaciones accidentales de clientes con suscripciones activas.
3. **Definir Índices para Rendimiento:**
   - Índices compuestos en columnas de búsqueda recurrente: `CREATE INDEX idx_subscriptions_customer_status ON subscriptions (customer_id, status)`.
   - Índices en llaves foráneas y campos de filtro de webhooks (`external_id`).
4. **Manejo de Concurrencia:**
   - Uso de `SELECT ... FOR UPDATE` o niveles de aislamiento transaccional `REPEATABLE READ` al procesar asignaciones de despachos o renovaciones.

## Restricciones y Errores a Evitar
- **NUNCA** permitir que la unicidad de despacho por período dependa únicamente de un `SELECT` previo en Node.js; dos hilos concurrentes violarán la regla sin un `UNIQUE` constraint en PostgreSQL.
- Evitar tipos genéricos `TEXT` sin restricciones de longitud en campos identificadores o estados con valores finitos.
- Usar `TIMESTAMPTZ` (UTC) en todas las fechas, nunca `TIMESTAMP` sin zona horaria.

## Checklist de Calidad
- [ ] Todas las tablas tienen clave primaria `UUID` o `BIGINT GENERATED ALWAYS AS IDENTITY`.
- [ ] La tabla de despachos cuenta con el índice/constraint único `(subscription_id, period_id)`.
- [ ] Todas las claves foráneas tienen índice explícito para evitar bloqueos en operaciones de eliminación/actualización.
- [ ] Las fechas se almacenan como `timestamptz`.

## Criterios Verificables de Finalización
- Scripts DDL ejecutables en PostgreSQL sin errores de sintaxis ni violaciones de integridad.
- Diagrama relacional o documentación de tablas actualizado en `docs/`.

## Referencias Locales
- Reglas críticas: [.agents/rules/critical-business-rules.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/critical-business-rules.md)
