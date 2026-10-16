# Documentación de API para el Equipo Frontend (NestJS v1)

> 📌 **Ubicación completa y detallada:** Puedes consultar la versión exhaustiva en [`docs/api/frontend-api-reference.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/api/frontend-api-reference.md).
> 🌐 **Swagger UI Interactivo:** `http://localhost:3000/api/docs`

---

## 🚀 Resumen Rápido de Conexión

- **URL Base:** `http://localhost:3000/api/v1`
- **Autenticación:** Header `Authorization: Bearer <token>`
- **Content-Type:** `application/json`

---

## 📋 Endpoints Principales

### 1. Autenticación (`/auth`)
- `POST /auth/login`: `{ email: string, role?: 'USER' | 'ADMIN' | 'SUPERADMIN' }` $\to$ `{ accessToken, user }`

### 2. Catálogo y Checkout de Suscripciones (`/subscriptions`)
- `GET /subscriptions/plans`: Lista de planes mensuales y prepagos (trimestral/anual con descuento).
- `POST /subscriptions/checkout`: `{ planId, paymentMethod: { provider, gatewayCardToken, cardBrand, last4, expMonth, expYear } }`
  - **Retorna HTTP 202 Accepted:** `{ subscriptionId, status: "PENDING", paymentStatus: "QUEUED_FOR_PROCESSING" }`.
  - La orden se encola a RabbitMQ y se confirma asíncronamente con la pasarela.
- `POST /subscriptions/:id/pause`: `{ resumeDate: "2026-12-01T00:00:00.000Z" }` $\to$ Pausa temporal.
- `POST /subscriptions/:id/resume`: Reactiva una suscripción pausada.
- `POST /subscriptions/:id/cancel`: `{ reason?: string }` $\to$ Cancela renovación futura **sin borrar cajitas ya pagadas**.

### 3. Dirección y Autoservicio de Clientes (`/customers`)
- `PUT /customers/address`: `{ street, city, state, postalCode, country, additionalInfo? }` $\to$ Actualiza dirección antes del corte mensual.

### 4. Consultas del Dashboard del Suscriptor (`/queries`)
- `GET /queries/me`: Perfil del suscriptor en sesión.
- `GET /queries/my-subscriptions`: Historial y suscripciones activas del usuario.
- `GET /queries/my-fulfillments`: Historial de cajitas mensuales, estados (`SCHEDULED`, `DISPATCHED`, `DELIVERED`) y números de guía (`trackingNumber`).

### 5. Bodega y Administración (`/admin` - Requiere `ADMIN` o `SUPERADMIN`)
- `POST /admin/fulfillments/cutoff/:periodId`: Corte de inventario mensual (cajitas pasan a `IN_PREPARATION`).
- `GET /admin/fulfillments/manifest/:periodId`: Manifiesto de armado para bodega cruzado con las preferencias de café de los clientes.
- `POST /admin/fulfillments/bulk-dispatch/:periodId`: Generación de guías con la transportadora y paso a `DISPATCHED`.
- `POST /admin/fulfillments/:id/incident`: `{ reason: string }` $\to$ Registro de devolución o novedad de entrega (`RETURNED`).
- `GET /admin/metrics` *(Solo `SUPERADMIN`)*: Métricas financieras, cálculo de MRR y cajas activas.

---

## 📦 Interfaces TypeScript Listas para Copiar al Frontend

Para tipar tus peticiones en Axios / Fetch / TanStack Query, consulta la sección 4 de [`docs/api/frontend-api-reference.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/api/frontend-api-reference.md#4-archivo-de-interfaces-typescript-para-el-frontend).
