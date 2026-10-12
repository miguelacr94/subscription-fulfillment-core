# Guía y Reglas Globales de Agentes - Proyecto Procode (Suscripciones de Cajitas)

Este repositorio contiene la arquitectura, modelo de dominio y código backend para una plataforma de suscripciones mensuales de cajitas (NestJS + TypeScript strict + PostgreSQL + Arquitectura Hexagonal + Docker).

---

## 1. Principios de Gobierno y Fuente de Verdad

1. **Fuente de verdad:** El plan maestro en [proyecto.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/proyecto.md), los ADRs aprobados en `docs/decisions/` y las reglas en `.agents/rules/` son de obligado cumplimiento.
2. **Sin suposiciones no autorizadas:** Las decisiones comerciales no confirmadas deben registrarse en [pending-decisions.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/decisions/pending-decisions.md) y ser elevadas al Business Analyst / Tech Lead.
3. **Contratos inmutables sin consenso:** Ningún agente puede modificar unilateralmente interfaces compartidas, DTOs públicos ni contratos de APIs/webhooks sin la validación del Arquitecto y el Revisor de Código.
4. **Respeto a los Límites Hexagonales:** El núcleo de dominio (`domain/`) no debe tener dependencias de NestJS, TypeORM/Prisma, SDKs de proveedores ni frameworks externos.
5. **Calidad de base de datos:** Cada cambio de esquema requiere migraciones reproducibles y seguras con rollback. Las restricciones de integridad y unicidad residen en PostgreSQL.
6. **Integridad de pagos y despachos:** Idempotencia estricta en webhooks y llamadas de pago. Nunca confiar en el frontend como comprobante de pago. La asignación de cajas a períodos mensuales es transaccional y resistente a condiciones de carrera.
7. **Verificación real:** No declarar pruebas exitosas ni tareas completadas sin ejecución y validación comprobada. No inventar endpoints ni capacidades de pasarelas de pago.

---

## 2. Equipo de Agentes Especializados

Cada agente opera bajo una definición de rol, alcance y restricciones en `.agents/agents/`:

| Rol / Agente | Archivo de Definición | Enfoque Principal |
| :--- | :--- | :--- |
| **Project Orchestrator / Tech Lead** | [.agents/agents/project-orchestrator.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/project-orchestrator.md) | Desglose de tareas, coordinación del backlog, bloqueo de conflictos. |
| **Business Analyst** | [.agents/agents/business-analyst.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/business-analyst.md) | Criterios de aceptación, reglas comerciales, políticas de suscripción y despacho. |
| **Software Architect** | [.agents/agents/software-architect.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/software-architect.md) | Módulos NestJS, límites hexagonales, puertos/adaptadores y ADRs. |
| **Backend Engineer** | [.agents/agents/backend-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/backend-engineer.md) | Implementación de casos de uso, controladores, DTOs y adaptadores secundarios. |
| **Database Engineer** | [.agents/agents/database-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/database-engineer.md) | Esquemas PostgreSQL, migraciones, índices, bloqueos y restricciones de unicidad. |
| **Payment Integration Specialist** | [.agents/agents/payment-integration-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/payment-integration-specialist.md) | Pasarelas (Treli, Mercado Pago), webhooks, idempotencia y conciliación. |
| **Subscriptions & Fulfillment Specialist** | [.agents/agents/subscriptions-fulfillment-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/subscriptions-fulfillment-specialist.md) | Ciclos de vida, asignación transaccional mensual, despachos múltiples. |
| **QA & Test Engineer** | [.agents/agents/qa-test-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/qa-test-engineer.md) | Suites de pruebas unitarias, integración, concurrencia, contratos y E2E. |
| **Security Engineer** | [.agents/agents/security-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/security-engineer.md) | Verificación de firmas de webhook, autenticación, RBAC, hash de secretos y OWASP. |
| **DevOps & SRE Engineer** | [.agents/agents/devops-sre-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/devops-sre-engineer.md) | Dockerfiles, Docker Compose, CI/CD, observabilidad, backups y migraciones seguras. |
| **Code Reviewer** | [.agents/agents/code-reviewer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/code-reviewer.md) | Revisión independiente estricta, aprobación de diffs y detección de regresiones. |
| **Data Analytics Specialist** | [.agents/agents/data-analytics-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/data-analytics-specialist.md) | Encuestas dinámicas versionadas, métricas de retención/churn y modelos analíticos. |

---

## 3. Matriz de Skills Reutilizables

Ubicados en `.agents/skills/<skill-name>/SKILL.md`:

- `nestjs-module-design`: Diseño modular de NestJS respetando inyección de dependencias desacoplada.
- `typescript-quality`: Modo estricto de TypeScript, tipado exhaustivo, sin `any`.
- `hexagonal-architecture`: Separación de capas Domain, Application y Infrastructure.
- `postgres-data-modeling`: Modelado relacional, constraints de unicidad compuestas, índices y FKs.
- `database-migrations`: Creación, prueba y rollback seguro de migraciones.
- `payment-integrations`: Manejo de pagos, webhook payloads, idempotency keys, proveedores Treli / Mercado Pago.
- `subscription-domain`: Lógica de suscripciones, estados independientes, cobros recurrentes y pausas.
- `fulfillment-domain`: Calendario mensual de cajas, despachos, corte de preparación y entregas.
- `shipping-integrations`: Puertos y adaptadores para transportadoras y tracking.
- `api-contracts`: DTOs validados con `class-validator`, OpenAPI/Swagger y tipado inmutable.
- `testing-strategy`: Pirámide de pruebas (Jest, Supertest, testcontainers) y tests de concurrencia.
- `application-security`: Cifrado, firma HMAC de webhooks, rate limiting y sanitización.
- `observability-operations`: Logging estructurado con correlation IDs, métricas de negocio y health checks.
- `code-review`: Checklist de aprobación independiente antes de mergear código a la rama principal.
- `analytics-data-quality`: Versionado inmutable de encuestas de preferencias y snapshots de respuestas.

---

## 4. Flujo Obligatorio de Desarrollo

```mermaid
flowchart LR
    A[1. Backlog Task] --> B[2. BA & Acceptance Criteria]
    B --> C[3. Architect & Boundaries]
    C --> D[4. Backend/DB Implementation]
    D --> E[5. QA Tests Verification]
    E --> F[6. Security Review]
    F --> G[7. Independent Code Review]
    G --> H[8. Merge & Task Done]
```

Ninguna funcionalidad se considera completada sin pasar por pruebas de QA y revisión independiente por el **Code Reviewer**.
