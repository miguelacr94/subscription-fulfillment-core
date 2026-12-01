# Subscription Fulfillment Core

> Plataforma backend empresarial para la gestión de suscripciones mensuales recurrentes y orquestación de despachos (*fulfillment*) de cajitas temáticas.

Construida como un **Monolito Modular** bajo **Arquitectura Hexagonal (Ports & Adapters)** con **NestJS**, **TypeScript (Strict Mode)**, **PostgreSQL 16**, **RabbitMQ** y **Docker**.

---

## Tabla de Contenidos

- [Arquitectura y Principios de Diseño](#arquitectura-y-principios-de-diseño)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Inicio Rápido (Docker y Local)](#inicio-rápido-docker-y-local)
- [Variables de Entorno](#variables-de-entorno)
- [Scripts Disponibles](#scripts-disponibles)
- [Documentación de API y Frontend](#documentación-de-api-y-frontend)
- [Gobernanza y Sistema Multi-Agente](#gobernanza-y-sistema-multi-agente)

---

## Arquitectura y Principios de Diseño

El sistema separa estrictamente la lógica de negocio de los detalles de infraestructura mediante **Arquitectura Hexagonal**:

```text
  [HTTP / Webhooks / CLI]  ──▶  Primary Adapters (Controllers)
                                        │
                                        ▼
                               Application Layer (Use Cases)
                                        │
                                        ▼
                                 Domain Layer (Pure TS)
                                        ▲
                                        │
  [PostgreSQL / Gateways]  ◀──  Secondary Adapters (Repositories & Clients)
```

### Reglas de Negocio Críticas
- **Aislamiento de Dominio:** Las entidades y reglas en `domain/` no dependen de NestJS, drivers de base de datos ni SDKs externos.
- **Ciclos de Vida Desacoplados:** Un `Customer` puede tener múltiples `Subscription` activas; cada suscripción genera de forma independiente sus `PaymentOrder` y `FulfillmentOrder`. Cancelar una suscripción detiene futuras renovaciones sin afectar despachos ya pagados.
- **Unicidad Transaccional de Despachos:** Protegida a nivel de PostgreSQL mediante la restricción compuesta `UNIQUE (subscription_id, period_id)` para evitar duplicados bajo concurrencia.
- **Idempotencia en Webhooks:** Todos los eventos de pasarelas de pago (**Treli**, **Mercado Pago**) se validan criptográficamente y se registran con llave de idempotencia antes de mutar estados.
- **Encuestas Versionadas Inmutables:** Las preferencias de los clientes se almacenan como snapshots vinculados a la versión exacta de la encuesta para garantizar integridad analítica histórica.

---

## Stack Tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Runtime & Lenguaje** | Node.js 20+, TypeScript 5.7 (`strict: true`) |
| **Framework** | NestJS 10 |
| **Base de Datos** | PostgreSQL 16 (`pg` driver nativo + migraciones SQL deterministas) |
| **Mensajería / Colas** | RabbitMQ 3.13 (Management UI incluida) |
| **Validación & Contratos** | `class-validator`, `class-transformer`, OpenAPI / Swagger |
| **Autenticación** | JWT (`@nestjs/jwt`) + RBAC |
| **Observabilidad** | `@nestjs/terminus` (Health Checks) |
| **Testing** | Jest, Supertest |
| **Infraestructura** | Docker & Docker Compose |

---

## Estructura del Proyecto

```text
.
├── src/
│   ├── core/                    # Infraestructura compartida, migraciones SQL y utilidades base
│   ├── modules/
│   │   ├── admin/               # Operaciones administrativas y gestión interna
│   │   ├── auth/                # Autenticación JWT y control de acceso
│   │   ├── customers/           # Gestión de clientes y perfiles
│   │   ├── fulfillment/         # Asignación mensual de cajas, cortes y despachos
│   │   ├── health/              # Endpoints de salud (Terminus)
│   │   ├── payments/            # Pasarelas (Treli, Mercado Pago), webhooks e idempotencia
│   │   ├── plans/               # Catálogo de planes y precios
│   │   ├── queries/             # Consultas de lectura y reportes
│   │   ├── subscriptions/       # Ciclo de vida de suscripciones recurrentes
│   │   └── surveys/             # Encuestas dinámicas versionadas
│   ├── app.module.ts
│   └── main.ts
├── docs/                        # Documentación técnica, API, roadmap y decisiones (ADRs)
├── .agents/                     # Gobernanza, reglas, roles de agentes y skills
├── docker-compose.yml           # Orquestación local (PostgreSQL, RabbitMQ, API)
└── Dockerfile                   # Build multi-stage para producción
```

---

## Inicio Rápido (Docker y Local)

### Requisitos Previos
- **Node.js** `>= 20.x` y **npm**
- **Docker** y **Docker Compose**

### 1. Configurar variables de entorno
```bash
cp .env.example .env
```

### 2. Levantar todo el stack con Docker Compose
```bash
docker compose up -d --build
```
Esto iniciará automáticamente:
- **API NestJS:** `http://localhost:3000`
- **Swagger UI:** `http://localhost:3000/api/docs`
- **PostgreSQL 16:** `localhost:5432` (ejecuta la migración inicial automáticamente)
- **RabbitMQ Management UI:** `http://localhost:15672`

### 3. Desarrollo local (solo infraestructura en Docker)
Si prefieres ejecutar la API localmente con *hot-reload*:

```bash
# Levantar solo PostgreSQL y RabbitMQ
docker compose up -d postgres rabbitmq

# Instalar dependencias
npm install

# Ejecutar en modo desarrollo
npm run start:dev
```

---

## Variables de Entorno

Consulta [`.env.example`](./.env.example) para la lista completa. Las principales son:

| Variable | Descripción | Valor por defecto (local) |
| :--- | :--- | :--- |
| `PORT` | Puerto HTTP de la API | `3000` |
| `NODE_ENV` | Entorno de ejecución | `development` |
| `DB_HOST` / `DB_PORT` | Host y puerto de PostgreSQL | `localhost` / `5432` |
| `DB_USER` / `DB_PASSWORD` / `DB_NAME` | Credenciales y base de datos | Ver `.env.example` |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | Secreto (mín. 32 bytes) y expiración JWT | `15m` |
| `TRELI_API_KEY` / `TRELI_WEBHOOK_SECRET` | Credenciales y firma de Treli | — |
| `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET` | Credenciales y firma de Mercado Pago | — |
| `RABBITMQ_URL` | URI de conexión AMQP a RabbitMQ | `amqp://...@localhost:5672` |

---

## Scripts Disponibles

```bash
# Desarrollo y compilación
npm run start:dev      # Inicia la API en modo watch
npm run build          # Compila el proyecto a dist/
npm run start:prod     # Ejecuta el build de producción

# Calidad de código
npm run typecheck      # Verifica tipado estricto (tsc --noEmit)
npm run lint           # Ejecuta ESLint (--max-warnings 0)
npm run format         # Formatea código con Prettier

# Pruebas automatizadas
npm run test           # Pruebas unitarias (Jest)
npm run test:cov       # Cobertura de pruebas
npm run test:e2e       # Pruebas End-to-End (Supertest)
```

---

## Documentación de API y Frontend

- **Swagger UI Interactivo:** `http://localhost:3000/api/docs`
- **Referencia Completa para Frontend (Endpoints, DTOs y Modelos):** [`docs/api/frontend-api-reference.md`](./docs/api/frontend-api-reference.md)
- **Guía Rápida de Conexión Frontend:** [`API_FRONTEND_DOCS.md`](./API_FRONTEND_DOCS.md)

---

## Gobernanza y Sistema Multi-Agente

Este repositorio incluye una arquitectura de gobernanza con **12 agentes especializados** y **15 skills reutilizables**:

- **Plan Maestro:** [`proyecto.md`](./proyecto.md)
- **Reglas Globales:** [`AGENTS.md`](./AGENTS.md) · [`GEMINI.md`](./GEMINI.md)
- **Reglas del Workspace:** [`.agents/rules/`](./.agents/rules/)
- **Roles de Agentes:** [`.agents/agents/`](./.agents/agents/)
- **Skills Reutilizables:** [`.agents/skills/`](./.agents/skills/)
- **Roadmap y Backlog:** [`docs/project/roadmap.md`](./docs/project/roadmap.md) · [`docs/project/backlog.md`](./docs/project/backlog.md)
- **Decisiones Pendientes (ADRs):** [`docs/decisions/pending-decisions.md`](./docs/decisions/pending-decisions.md)
- **Protocolos de Colaboración:** [`docs/collaboration/`](./docs/collaboration/)
