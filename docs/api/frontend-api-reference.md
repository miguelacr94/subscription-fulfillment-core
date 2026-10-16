# Guía y Referencia de API para Frontend - Plataforma Procode

Esta documentación está diseñada específicamente para el equipo de desarrollo Frontend (React, Next.js, Vue, Angular o Mobile). Contiene todos los endpoints, esquemas de petición, modelos de respuesta, códigos de error y las interfaces TypeScript listas para copiar y utilizar.

---

## 1. Convenciones Globales y Autenticación

### 1.1 Base URL
- **Desarrollo local (Docker o Node):** `http://localhost:3000/api/v1`
- **Documentación interactiva (Swagger UI):** `http://localhost:3000/api/docs`
- **Header Correlation ID:** Todas las peticiones reciben en los headers de respuesta el valor `x-correlation-id` para trazabilidad en logs.

### 1.2 Autenticación (JWT Bearer Token)
Los endpoints protegidos requieren enviar el token JWT en el encabezado HTTP:
```http
Authorization: Bearer <accessToken>
```

### 1.3 Roles de Usuario y Jerarquía
Existen 3 roles en el sistema con herencia jerárquica:
- **`USER`**: Cliente/Suscriptor. Acceso a sus propios datos, compras y autoservicio.
- **`ADMIN`**: Operador de bodega y gestión de catálogo. Hereda todos los permisos de `USER` más corte de inventario, manifiestos de empaque y despacho con transportadoras.
- **`SUPERADMIN`**: Administrador del negocio. Hereda permisos de `ADMIN` más métricas financieras (MRR, churn) y cambio de roles de usuarios.

### 1.4 Formato Estándar de Errores (RFC 7807 / NestJS)
Cuando una petición falla (HTTP 400, 401, 403, 404, 500), la respuesta tiene la siguiente estructura:

```json
{
  "statusCode": 400,
  "message": "La fecha de reanudación debe ser futura.",
  "error": "Bad Request",
  "timestamp": "2026-10-16T13:45:00.000Z",
  "path": "/api/v1/subscriptions/sub-123/pause",
  "correlationId": "8f9a2e10-c4e1-45bc-9182-938210fe9123"
}
```

---

## 2. Mapa Rápido de Endpoints

| Método | Endpoint | Rol Requerido | Descripción |
| :--- | :--- | :---: | :--- |
| **POST** | `/auth/login` | *Público* | Iniciar sesión y obtener JWT con rol |
| **GET** | `/subscriptions/plans` | *Público* | Obtener catálogo de planes (mensual y prepagos) |
| **POST** | `/subscriptions/checkout` | `USER` | Iniciar compra asíncrona de suscripción (HTTP 202) |
| **POST** | `/subscriptions/:id/pause` | `USER` | Pausar suscripción temporalmente |
| **POST** | `/subscriptions/:id/resume` | `USER` | Reanudar suscripción en pausa |
| **POST** | `/subscriptions/:id/cancel` | `USER` | Cancelar renovación recurrente (sin afectar cajas pagadas) |
| **PUT** | `/customers/address` | `USER` | Actualizar dirección de entrega antes del corte |
| **GET** | `/queries/me` | `USER` | Consultar perfil del cliente autenticado |
| **GET** | `/queries/my-subscriptions` | `USER` | Listar suscripciones activas del cliente |
| **GET** | `/queries/my-fulfillments` | `USER` | Consultar estado y tracking de envíos de cajitas |
| **GET** | `/admin/customers` | `ADMIN` | Listar todos los clientes y total de suscripciones |
| **GET** | `/admin/fulfillments` | `ADMIN` | Consultar estado global de órdenes de despacho |
| **POST** | `/admin/fulfillments/:id/dispatch` | `ADMIN` | Marcar orden individual como despachada con transportadora |
| **POST** | `/admin/fulfillments/cutoff/:periodId`| `ADMIN`| Ejecutar corte mensual de inventario (batch) |
| **GET** | `/admin/fulfillments/manifest/:periodId`| `ADMIN`| Obtener manifiesto de empaque con preferencias de encuestas |
| **POST** | `/admin/fulfillments/bulk-dispatch/:periodId`| `ADMIN`| Despacho masivo y generación de guías con transportadora |
| **POST** | `/admin/fulfillments/:id/incident` | `ADMIN`| Reportar devolución o incidente logístico |
| **POST** | `/admin/periods` | `ADMIN` | Crear nuevo período mensual de cajitas |
| **PATCH**| `/admin/users/:id/role` | `SUPERADMIN`| Cambiar rol de un usuario |
| **GET** | `/admin/metrics` | `SUPERADMIN`| Consultar MRR, clientes y métricas de plataforma |
| **GET** | `/health` | *Público* | Healthcheck del sistema y dependencias |

---

## 3. Especificación Detallada por Módulo

### 3.1 Módulo: Autenticación (`/api/v1/auth`)

#### `POST /auth/login`
- **Acceso:** Público.
- **Descripción:** Autentica al usuario o genera un token de prueba con el rol especificado.

**Request Body:**
```typescript
interface LoginDto {
  email: string; // Email válido
  role?: 'USER' | 'ADMIN' | 'SUPERADMIN'; // Opcional, por defecto 'USER'
}
```

*Ejemplo Request:*
```json
{
  "email": "suscriptor@procode.dev",
  "role": "USER"
}
```

**Response (HTTP 200 OK):**
```typescript
interface LoginResponse {
  accessToken: string;
  user: {
    userId: string;
    email: string;
    role: 'USER' | 'ADMIN' | 'SUPERADMIN';
  };
}
```

*Ejemplo Response:*
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "user-7375736372",
    "email": "suscriptor@procode.dev",
    "role": "USER"
  }
}
```

---

### 3.2 Módulo: Catálogo y Suscripciones (`/api/v1/subscriptions`)

#### `GET /subscriptions/plans`
- **Acceso:** Público.
- **Descripción:** Obtiene los planes comerciales vigentes (mensual recurrente y prepagos trimestral/anual con descuento).

**Response (HTTP 200 OK):**
```typescript
interface PlanSummary {
  id: string;
  code: string;
  name: string;
  description: string;
  billingCycle: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  isPrepaid: boolean;
  totalBoxesPerCycle: number;
  priceUsd: number;
}
```

*Ejemplo Response:*
```json
[
  {
    "id": "plan-monthly-1",
    "code": "PLAN_MONTHLY_COFFEE",
    "name": "Plan Mensual Recurrente",
    "description": "1 cajita temática de café cada mes. Cancela cuando quieras.",
    "billingCycle": "MONTHLY",
    "isPrepaid": false,
    "totalBoxesPerCycle": 1,
    "priceUsd": 49.99
  },
  {
    "id": "plan-prep-quarterly-3",
    "code": "PLAN_QUARTERLY_PREPAID",
    "name": "Plan Trimestral Prepago (3 Cajitas)",
    "description": "1 cobro único que cubre 3 meses de cajitas con 10% de descuento.",
    "billingCycle": "QUARTERLY",
    "isPrepaid": true,
    "totalBoxesPerCycle": 3,
    "priceUsd": 134.99
  },
  {
    "id": "plan-prep-annual-12",
    "code": "PLAN_ANNUAL_PREPAID",
    "name": "Plan Anual Prepago (12 Cajitas)",
    "description": "1 cobro único que cubre el año completo (12 cajitas) con 20% de descuento.",
    "billingCycle": "ANNUAL",
    "isPrepaid": true,
    "totalBoxesPerCycle": 12,
    "priceUsd": 479.88
  }
]
```

---

#### `POST /subscriptions/checkout`
- **Acceso:** Protegido (`USER`, `ADMIN`, `SUPERADMIN`).
- **Descripción:** Inicia el proceso de checkout. Dado que las pasarelas pueden demorar en responder, **el backend responde inmediatamente con HTTP 202 Accepted** y delega el cobro y la asignación de cajitas a las colas asíncronas de RabbitMQ.

**Request Body:**
```typescript
interface CheckoutDto {
  planId: string;
  paymentMethod: {
    provider: 'TRELI' | 'MERCADO_PAGO';
    gatewayCardToken: string;
    cardBrand: string; // Ej: 'VISA', 'MASTERCARD'
    last4: string; // 4 dígitos
    expMonth: number; // 1-12
    expYear: number; // Ej: 2028
  };
}
```

*Ejemplo Request:*
```json
{
  "planId": "plan-monthly-1",
  "paymentMethod": {
    "provider": "TRELI",
    "gatewayCardToken": "tok_live_9a8b7c6d5e4f3a2b1c",
    "cardBrand": "VISA",
    "last4": "4242",
    "expMonth": 12,
    "expYear": 2028
  }
}
```

**Response (HTTP 202 Accepted):**
```typescript
interface CheckoutSubscriptionOutput {
  subscriptionId: string;
  status: string; // 'PENDING'
  paymentStatus: string; // 'QUEUED_FOR_PROCESSING'
  message: string;
}
```

*Ejemplo Response:*
```json
{
  "subscriptionId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "status": "PENDING",
  "paymentStatus": "QUEUED_FOR_PROCESSING",
  "message": "Su orden de suscripción ha sido recibida y está siendo procesada de forma segura por la pasarela de pagos."
}
```

---

#### `POST /subscriptions/:id/pause`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Pausa la suscripción activa del suscriptor autenticado hasta una fecha futura. Evita cobros recurrentes durante la pausa.

**Parámetros de Ruta:**
- `id`: ID de la suscripción (ej: `sub-101`).

**Request Body:**
```typescript
interface PauseSubscriptionDto {
  resumeDate: string; // Fecha en formato ISO 8601 (debe ser futura)
}
```

*Ejemplo Request:*
```json
{
  "resumeDate": "2026-12-01T00:00:00.000Z"
}
```

**Response (HTTP 200 OK):**
```typescript
interface PauseSubscriptionOutput {
  subscriptionId: string;
  status: 'PAUSED';
  pausedUntil: string;
}
```

---

#### `POST /subscriptions/:id/resume`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Reactiva de inmediato una suscripción que se encontraba en estado `PAUSED`.

**Parámetros de Ruta:**
- `id`: ID de la suscripción.

**Response (HTTP 200 OK):**
```typescript
interface ResumeSubscriptionOutput {
  subscriptionId: string;
  status: 'ACTIVE';
}
```

---

#### `POST /subscriptions/:id/cancel`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Cancela la renovación recurrente de la suscripción.
  > **Regla de Negocio Crítica:** Cancelar la suscripción **NO** cancela ni elimina los despachos de cajitas que el cliente ya pagó y que están en cola de empaque o envío.

**Request Body:**
```typescript
interface CancelSubscriptionDto {
  reason?: string; // Motivo opcional
}
```

*Ejemplo Request:*
```json
{
  "reason": "Viaje prolongado fuera del país"
}
```

**Response (HTTP 200 OK):**
```typescript
interface CancelSubscriptionOutput {
  subscriptionId: string;
  status: 'CANCELLED';
  cancelledAt: string;
  notice: string;
}
```

*Ejemplo Response:*
```json
{
  "subscriptionId": "sub-101",
  "status": "CANCELLED",
  "cancelledAt": "2026-10-16T14:00:00.000Z",
  "notice": "Renovaciones futuras canceladas. Los despachos de cajitas ya pagados continuarán su entrega."
}
```

---

### 3.3 Módulo: Perfil y Dirección (`/api/v1/customers`)

#### `PUT /customers/address`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Permite al cliente actualizar su dirección de envío antes de la fecha de corte mensual.

**Request Body:**
```typescript
interface UpdateShippingAddressDto {
  street: string; // Mínimo 3 caracteres
  city: string;
  state: string; // Departamento o región
  postalCode: string;
  country: string;
  additionalInfo?: string; // Indicaciones adicionales (apto, portería, etc.)
}
```

*Ejemplo Request:*
```json
{
  "street": "Carrera 15 # 93-60",
  "city": "Bogotá",
  "state": "Cundinamarca",
  "postalCode": "110221",
  "country": "Colombia",
  "additionalInfo": "Torre B, Apto 502. Entregar en portería con citófono."
}
```

**Response (HTTP 200 OK):**
```typescript
interface UpdateShippingAddressOutput {
  customerId: string;
  shippingAddress: string;
  notice: string;
}
```

*Ejemplo Response:*
```json
{
  "customerId": "cust-101",
  "shippingAddress": "Carrera 15 # 93-60, Torre B, Apto 502. Entregar en portería con citófono., Bogotá, Cundinamarca, 110221, Colombia",
  "notice": "Dirección actualizada. Aplicará para todos los despachos no despachados ni cerrados."
}
```

---

### 3.4 Módulo: Consultas del Usuario (`/api/v1/queries`)

#### `GET /queries/me`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Retorna los datos básicos del usuario en sesión.

**Response (HTTP 200 OK):**
```json
{
  "userId": "cust-101",
  "email": "cliente@procode.dev",
  "role": "USER",
  "memberSince": "2026-10-12"
}
```

---

#### `GET /queries/my-subscriptions`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Lista las suscripciones activas del cliente para renderizar en su dashboard.

**Response (HTTP 200 OK):**
```typescript
interface UserSubscriptionSummary {
  subscriptionId: string;
  planName: string;
  status: 'ACTIVE' | 'PAUSED' | 'PAST_DUE' | 'CANCELLED';
  billingCycle: 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  priceUsd: number;
  nextDeliveryPeriod: string; // Ej: '2026-11'
}
```

*Ejemplo Response:*
```json
[
  {
    "subscriptionId": "sub-101",
    "planName": "Caja Selección Cafés de Colombia",
    "status": "ACTIVE",
    "billingCycle": "MONTHLY",
    "priceUsd": 49.99,
    "nextDeliveryPeriod": "2026-11"
  }
]
```

---

#### `GET /queries/my-fulfillments`
- **Acceso:** Protegido (`USER`).
- **Descripción:** Entrega el histórico y estado de rastreo de las cajitas del cliente.

**Response (HTTP 200 OK):**
```typescript
interface UserFulfillmentSummary {
  fulfillmentId: string;
  periodCode: string; // Ej: '2026-10'
  themeTitle: string; // Título de la edición mensual
  status: 'SCHEDULED' | 'IN_PREPARATION' | 'DISPATCHED' | 'DELIVERED' | 'RETURNED';
  carrier?: string; // Transportadora asignada
  trackingNumber?: string; // Número de guía
}
```

*Ejemplo Response:*
```json
[
  {
    "fulfillmentId": "ful-101-oct",
    "periodCode": "2026-10",
    "themeTitle": "Caja Selección Especial de Café",
    "status": "DISPATCHED",
    "carrier": "Coordinadora / Servientrega Logística",
    "trackingNumber": "TRACK-2026-CO-889900"
  },
  {
    "fulfillmentId": "ful-101-nov",
    "periodCode": "2026-11",
    "themeTitle": "Caja Selección Cafés de Nariño",
    "status": "SCHEDULED"
  }
]
```

---

### 3.5 Módulo: Operaciones de Bodega y Administración (`/api/v1/admin`)

> **Requisito de Permisos:** Requiere token con rol `ADMIN` o `SUPERADMIN`. Si un `USER` intenta consumir estos endpoints, la API responderá con `HTTP 403 Forbidden`.

#### `POST /admin/fulfillments/cutoff/:periodId`
- **Descripción:** Ejecuta el corte mensual de inventario. Pasa todas las cajitas en estado `SCHEDULED` a `IN_PREPARATION` para que bodega inicie el empaque.

**Parámetros de Ruta:**
- `periodId`: Código del período (ej: `2026-10`).

**Response (HTTP 200 OK):**
```json
{
  "periodCode": "2026-10",
  "preparedCount": 154
}
```

---

#### `GET /admin/fulfillments/manifest/:periodId`
- **Descripción:** Entrega la planilla de empaque para bodega. Cruza cada orden con la dirección de entrega y el snapshot inmutable de las preferencias de café del suscriptor (tueste, molienda, notas de sabor).

**Response (HTTP 200 OK):**
```typescript
interface PackingManifest {
  periodCode: string;
  generatedAt: string;
  totalBoxesToPack: number;
  items: Array<{
    orderId: string;
    subscriptionId: string;
    customerName: string;
    shippingAddress: string;
    preferences: Array<{
      code: string;
      text: string;
      selectedOptions?: string[];
      customText?: string;
    }>;
  }>;
}
```

*Ejemplo Response:*
```json
{
  "periodCode": "2026-10",
  "generatedAt": "2026-10-16T14:30:00.000Z",
  "totalBoxesToPack": 1,
  "items": [
    {
      "orderId": "box-e2e-1",
      "subscriptionId": "sub-101",
      "customerName": "Juan Carlos Pérez",
      "shippingAddress": "Carrera 7 # 72-10, Apto 402, Bogotá, Colombia",
      "preferences": [
        {
          "code": "COFFEE_ROAST_LEVEL",
          "text": "¿Qué nivel de tueste prefieres en tus granos?",
          "selectedOptions": ["opt-medium-dark"]
        },
        {
          "code": "PREPARATION_METHOD",
          "text": "¿Cuál es tu método de extracción principal?",
          "selectedOptions": ["opt-french-press"]
        }
      ]
    }
  ]
}
```

---

#### `POST /admin/fulfillments/bulk-dispatch/:periodId`
- **Descripción:** Genera masivamente las guías de envío conectándose a la transportadora, asigna los números de tracking y cambia el estado de los pedidos a `DISPATCHED`.

**Response (HTTP 200 OK):**
```typescript
interface BulkDispatchResult {
  periodCode: string;
  totalDispatched: number;
  carrier: string;
  waybills: Array<{
    orderId: string;
    trackingNumber: string;
    labelUrl?: string;
  }>;
}
```

*Ejemplo Response:*
```json
{
  "periodCode": "2026-10",
  "totalDispatched": 154,
  "carrier": "Coordinadora / Servientrega Logística",
  "waybills": [
    {
      "orderId": "box-e2e-1",
      "trackingNumber": "TRACK-893012-BOXE2E",
      "labelUrl": "https://labels.procode.dev/waybills/TRACK-893012-BOXE2E.pdf"
    }
  ]
}
```

---

#### `POST /admin/fulfillments/:id/incident`
- **Descripción:** Registra una novedad o devolución física reportada por la transportadora. Cambia el estado a `RETURNED`.

**Request Body:**
```typescript
interface ReportIncidentDto {
  reason: string; // Mínimo 5 caracteres
}
```

*Ejemplo Request:*
```json
{
  "reason": "Destinatario no reside en la dirección tras dos visitas de la transportadora"
}
```

**Response (HTTP 200 OK):**
```json
{
  "orderId": "box-e2e-1",
  "status": "RETURNED",
  "incidentReason": "Destinatario no reside en la dirección tras dos visitas de la transportadora"
}
```

---

#### `PATCH /admin/users/:id/role`
- **Acceso:** Exclusivo `SUPERADMIN`.
- **Descripción:** Modifica el rol y nivel de privilegios de un usuario.

**Request Body:**
```json
{
  "role": "ADMIN"
}
```

**Response (HTTP 200 OK):**
```json
{
  "userId": "user-cust-102",
  "role": "ADMIN"
}
```

---

#### `GET /admin/metrics`
- **Acceso:** Exclusivo `SUPERADMIN`.
- **Descripción:** Retorna el panel de métricas ejecutivas, cálculo de MRR (Ingreso Mensual Recurrente) y estado global de cajitas.

**Response (HTTP 200 OK):**
```typescript
interface PlatformMetrics {
  totalCustomers: number;
  totalActiveSubscriptions: number;
  estimatedMrrUsd: number;
  scheduledBoxesCount: number;
  dispatchedBoxesCount: number;
}
```

*Ejemplo Response:*
```json
{
  "totalCustomers": 240,
  "totalActiveSubscriptions": 310,
  "estimatedMrrUsd": 15496.90,
  "scheduledBoxesCount": 180,
  "dispatchedBoxesCount": 130
}
```

---

## 4. Archivo de Interfaces TypeScript para el Frontend

Puedes copiar el siguiente bloque directamente en tu proyecto frontend (ejemplo en `src/types/api.ts` o `types/subscriptions.ts`):

```typescript
// ============================================================================
// TIPOS E INTERFACES DEL BACKEND PROCODE (NESTJS API V1)
// ============================================================================

export type UserRole = 'USER' | 'ADMIN' | 'SUPERADMIN';

export type BillingCycle = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export type SubscriptionStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'PAUSED'
  | 'PAST_DUE'
  | 'CANCELLED'
  | 'EXPIRED';

export type FulfillmentStatus =
  | 'SCHEDULED'
  | 'IN_PREPARATION'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED';

export type PaymentProvider = 'TRELI' | 'MERCADO_PAGO';

// --- Autenticación ---
export interface LoginDto {
  email: string;
  role?: UserRole;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    userId: string;
    email: string;
    role: UserRole;
  };
}

// --- Planes y Checkout ---
export interface PlanSummary {
  id: string;
  code: string;
  name: string;
  description: string;
  billingCycle: BillingCycle;
  isPrepaid: boolean;
  totalBoxesPerCycle: number;
  priceUsd: number;
}

export interface PaymentMethodPayload {
  provider: PaymentProvider;
  gatewayCardToken: string;
  cardBrand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export interface CheckoutDto {
  planId: string;
  paymentMethod: PaymentMethodPayload;
}

export interface CheckoutSubscriptionOutput {
  subscriptionId: string;
  status: SubscriptionStatus;
  paymentStatus: 'QUEUED_FOR_PROCESSING' | 'SUCCEEDED' | 'FAILED';
  message: string;
}

// --- Autoservicio de Suscripciones ---
export interface PauseSubscriptionDto {
  resumeDate: string; // ISO 8601
}

export interface PauseSubscriptionOutput {
  subscriptionId: string;
  status: 'PAUSED';
  pausedUntil: string;
}

export interface ResumeSubscriptionOutput {
  subscriptionId: string;
  status: 'ACTIVE';
}

export interface CancelSubscriptionDto {
  reason?: string;
}

export interface CancelSubscriptionOutput {
  subscriptionId: string;
  status: 'CANCELLED';
  cancelledAt: string;
  notice: string;
}

// --- Clientes y Dirección ---
export interface UpdateShippingAddressDto {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  additionalInfo?: string;
}

export interface UpdateShippingAddressOutput {
  customerId: string;
  shippingAddress: string;
  notice: string;
}

// --- Consultas (Queries) ---
export interface UserProfileSummary {
  userId: string;
  email: string;
  role: UserRole;
  memberSince: string;
}

export interface UserSubscriptionSummary {
  subscriptionId: string;
  planName: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  priceUsd: number;
  nextDeliveryPeriod: string;
}

export interface UserFulfillmentSummary {
  fulfillmentId: string;
  periodCode: string;
  themeTitle: string;
  status: FulfillmentStatus;
  carrier?: string;
  trackingNumber?: string;
}

// --- Bodega y Administración ---
export interface PackingItem {
  orderId: string;
  subscriptionId: string;
  customerName: string;
  shippingAddress: string;
  preferences: Array<{
    code: string;
    text: string;
    selectedOptions?: readonly string[];
    customText?: string;
  }>;
}

export interface PackingManifest {
  periodCode: string;
  generatedAt: string;
  totalBoxesToPack: number;
  items: PackingItem[];
}

export interface BulkDispatchResult {
  periodCode: string;
  totalDispatched: number;
  carrier: string;
  waybills: Array<{
    orderId: string;
    trackingNumber: string;
    labelUrl?: string;
  }>;
}

export interface ReportIncidentDto {
  reason: string;
}

export interface PlatformMetrics {
  totalCustomers: number;
  totalActiveSubscriptions: number;
  estimatedMrrUsd: number;
  scheduledBoxesCount: number;
  dispatchedBoxesCount: number;
}

export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
  correlationId?: string;
}
```
