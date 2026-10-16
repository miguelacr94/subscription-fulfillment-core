# Procode - Plataforma de Suscripciones Mensuales de Cajitas

Backend profesional para la plataforma de suscripciones mensuales de cajitas temáticas, desarrollado con **NestJS**, **TypeScript (Strict Mode)**, **PostgreSQL**, **Arquitectura Hexagonal (Ports & Adapters)** y **Docker**.

---

## 🏛️ Gobernanza y Sistema de Agentes de IA

Este repositorio opera con un sistema integral de **12 Agentes Especializados** y **15 Skills Reutilizables**, configurados bajo los estándares de **Google Antigravity**.

- **Fuente de Verdad del Proyecto:** [proyecto.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/proyecto.md)
- **Instrucciones Globales:** [AGENTS.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/AGENTS.md) y [GEMINI.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/GEMINI.md)
- **Reglas del Workspace:** [.agents/rules/](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/)
  - [governance.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/governance.md): Honestidad técnica, inmutabilidad y separación de responsabilidades.
  - [critical-business-rules.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/critical-business-rules.md): Multi-suscripción, idempotencia en webhooks y unicidad en despachos.
  - [hexagonal-boundaries.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/hexagonal-boundaries.md): Aislamiento estricto del dominio.

---

## 👥 Equipo de Agentes Configurado

Los roles están documentados en [.agents/agents/](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/):

1. **Tech Lead / Orquestador:** [`project-orchestrator.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/project-orchestrator.md)
2. **Analista de Negocio:** [`business-analyst.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/business-analyst.md)
3. **Arquitecto de Software:** [`software-architect.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/software-architect.md)
4. **Ingeniero Backend:** [`backend-engineer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/backend-engineer.md)
5. **Ingeniero de Base de Datos:** [`database-engineer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/database-engineer.md)
6. **Especialista en Pagos (Treli/MP):** [`payment-integration-specialist.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/payment-integration-specialist.md)
7. **Especialista en Suscripciones y Fulfillment:** [`subscriptions-fulfillment-specialist.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/subscriptions-fulfillment-specialist.md)
8. **Ingeniero de Calidad y Pruebas (QA):** [`qa-test-engineer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/qa-test-engineer.md)
9. **Ingeniero de Seguridad (AppSec):** [`security-engineer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/security-engineer.md)
10. **Ingeniero DevOps y SRE:** [`devops-sre-engineer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/devops-sre-engineer.md)
11. **Revisor Independiente de Código:** [`code-reviewer.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/code-reviewer.md)
12. **Especialista en Analítica y Encuestas:** [`data-analytics-specialist.md`](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/data-analytics-specialist.md)

---

## 🧰 Skills Reutilizables (.agents/skills/)

Todas las habilidades cuentan con formato estándar `SKILL.md` y YAML frontmatter para progressive disclosure:
- `nestjs-module-design` • `typescript-quality` • `hexagonal-architecture`
- `postgres-data-modeling` • `database-migrations` • `payment-integrations`
- `subscription-domain` • `fulfillment-domain` • `shipping-integrations`
- `api-contracts` • `testing-strategy` • `application-security`
- `observability-operations` • `code-review` • `analytics-data-quality`

---

## 📋 Documentación de Proyecto y Gobernanza

- **Decisiones Pendientes:** [docs/decisions/pending-decisions.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/decisions/pending-decisions.md)
- **Roadmap Maestro:** [docs/project/roadmap.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/project/roadmap.md)
- **Backlog Técnico:** [docs/project/backlog.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/project/backlog.md)
- **Protocolo de Coordinación:** [docs/collaboration/agent-coordination-protocol.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/collaboration/agent-coordination-protocol.md)
- **Política de Aprobación de Código:** [docs/collaboration/review-and-approval-policy.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/collaboration/review-and-approval-policy.md)
- **Matriz de Responsabilidades (RACI):** [docs/collaboration/roles-and-responsibilities.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/collaboration/roles-and-responsibilities.md)
- **Guía de Uso de Agentes:** [docs/guides/agent-usage-guide.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/guides/agent-usage-guide.md)
- **Ejemplos de Tareas de Prueba:** [docs/guides/task-examples.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/guides/task-examples.md)

---

## 🌐 Documentación de API para el Equipo Frontend

- **Referencia Completa con Interfaces y Modelos:** [docs/api/frontend-api-reference.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/docs/api/frontend-api-reference.md)
- **Guía Rápida de Conexión:** [API_FRONTEND_DOCS.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/API_FRONTEND_DOCS.md)
- **Swagger UI Interactivo:** `http://localhost:3000/api/docs`

