# Límites de Arquitectura Hexagonal (Ports & Adapters)

Todos los agentes de ingeniería de software deben respetar la estructura de capas y la dirección de dependencias de la Arquitectura Hexagonal en cada módulo de NestJS.

## 1. Estructura Estándar por Módulo
Cada módulo de negocio en `src/modules/<modulo>/` debe seguir esta distribución:

```text
src/modules/<modulo>/
├── domain/                    # Capa de Dominio (Núcleo Puro)
│   ├── models/                # Entidades y Agregados del Dominio (clases TypeScript puras)
│   ├── value-objects/         # Objetos de Valor inmutables (ej: Money, SubscriptionPeriod, Email)
│   ├── events/                # Eventos de dominio
│   ├── exceptions/            # Excepciones de negocio de dominio
│   └── ports/                 # Interfaces que el dominio define (Contratos)
│       ├── outbound/          # Puertos de salida (Repositories, PaymentGatewayPort, NotificationPort)
│       └── inbound/           # Puertos de entrada (Interfaces de Casos de Uso)
│
├── application/               # Capa de Aplicación (Orquestación)
│   ├── use-cases/             # Implementación de Casos de Uso (ej: ProcessSubscriptionRenewalUseCase)
│   ├── commands/              # Comandos CQRS / DTOs de comando
│   ├── queries/               # Consultas CQRS / DTOs de lectura
│   └── dtos/                  # DTOs de entrada y salida a nivel de aplicación
│
└── infrastructure/            # Capa de Infraestructura (Adaptadores)
    ├── adapters/
    │   ├── primary/           # Controladores REST HTTP, Consumidores de Webhooks, CLI
    │   └── secondary/         # Implementaciones TypeORM/Postgres, Clientes HTTP Treli/MP, Transportadoras
    ├── persistence/           # Entidades TypeORM/Prisma, Schemas, Mappers (Domain <-> DB Entity)
    └── <modulo>.module.ts     # Módulo NestJS con Providers y Dependency Injection tokens
```

## 2. Regla Fundamental de Dependencias
```text
[ Infrastructure ] ───▶ [ Application ] ───▶ [ Domain ]
```
- **Domain:** NUNCA importa nada de `application`, `infrastructure`, `@nestjs/*` ni bibliotecas externas (excepto utilidades puras sin efectos secundarios).
- **Application:** Solo depende de `Domain`. NUNCA conoce controladores, TypeORM o clientes HTTP de terceros. Se comunica con el exterior exclusivamente a través de los puertos definidos en el dominio.
- **Infrastructure:** Depende de `Application` y `Domain`. Implementa los puertos secundarios y expone controladores que invocan los casos de uso a través de los puertos de entrada.

## 3. Mappers Obligatorios
- Queda terminantemente prohibido utilizar entidades de base de datos (`@Entity()`) directamente como entidades de dominio o respuestas en controladores.
- Debe existir un `EntityMapper` bidireccional:
  - `toDomain(dbRecord): DomainEntity`
  - `toPersistence(domainEntity): DatabaseEntity`
