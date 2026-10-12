# Reglas Críticas de Negocio - Modelo de Suscripciones y Despacho

Todos los agentes (especialmente Backend, Database, Payments y Subscriptions Specialists) deben internalizar estas reglas de negocio inmutables:

## 1. Relación Cliente - Suscripción - Despacho
1. **Multi-suscripción:** Un mismo cliente (`Customer`) puede tener una o más suscripciones activas (por ejemplo: una caja temática de café y una caja de libros).
2. **Ciclo de Cobro vs Ciclo de Entrega:**
   - Una suscripción genera órdenes de pago periódicas (`PaymentOrder`).
   - Cada pago exitoso (o prepago de suscripción anual/trimestral) otorga derecho a uno o varios despachos (`FulfillmentOrder`).
   - **Nunca** calcular el siguiente período de entrega basándose en la fecha del último despacho global del cliente; debe calcularse con base en la suscripción específica y su calendario contratado.
3. **Cancelaciones:** Si el cliente cancela la suscripción, se cancelan los cobros automáticos futuros. Los despachos ya pagados y calendarizados para períodos previos o en curso **se mantienen y se entregan**, salvo instrucción explícita de reembolso documentada.

## 2. Asignación Mensual de Cajitas y Concurrencia
1. **Período Mensual:** Cada caja mensual pertenece a un período definido en el calendario (ej: `2026-11` = Noviembre 2026).
2. **Restricción de Unicidad en BD:** En PostgreSQL debe existir una restricción de unicidad estricta:
   ```sql
   CONSTRAINT uq_fulfillment_subscription_period UNIQUE (subscription_id, period_id)
   ```
   No depender únicamente de validaciones en memoria de NestJS.
3. **Transaccionalidad en Asignación:** Al procesar un pago o webhook que gatilla la creación del despacho, la operación debe realizarse dentro de una transacción serializable o con `SELECT ... FOR UPDATE` sobre la suscripción para evitar condiciones de carrera si entran webhooks simultáneos.

## 3. Webhooks y Pasarelas de Pago (Treli y Mercado Pago)
1. **At-least-once Delivery:** Los proveedores de pago reintentan webhooks. La recepción puede ser duplicada, fuera de orden o desfasada.
2. **Tabla de Idempotencia:** Todo webhook recibido debe verificar y registrar su `event_id` o `idempotency_key` en PostgreSQL antes de ejecutar lógica de negocio. Si ya fue procesado, se responde inmediatamente HTTP 200/OK sin re-ejecutar efectos colaterales.
3. **Desacoplamiento de Estados:** El estado de un pago (`PENDING`, `AUTHORIZED`, `PAID`, `FAILED`, `REFUNDED`) debe registrarse en la entidad de pago y no mezclarse con el estado de la suscripción (`TRIAL`, `ACTIVE`, `PAUSED`, `CANCELLED`, `EXPIRED`).
4. **Verificación Criptográfica:** Todo webhook debe validar la firma en cabecera (HMAC-SHA256) antes de parsear y procesar el contenido.

## 4. Encuestas Dinámicas Versionadas
1. Las preguntas de preferencias o personalización de la caja deben almacenarse con esquema versionado (`survey_version_id`).
2. Las respuestas históricas del usuario deben ser inmutables. Si una pregunta cambia en una versión posterior, las respuestas anteriores deben conservar el significado y texto con el que fueron contestadas en su momento.
