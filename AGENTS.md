# AGENTS.md - Sistema Multi-Agente del Proyecto Procode

Este archivo define la gobernanza, las capacidades y el protocolo de colaboración para el equipo de agentes de Inteligencia Artificial que opera en este repositorio.

## Identificación del Proyecto
- **Proyecto:** Plataforma de Suscripciones Mensuales de Cajitas Sorpresa / Temáticas.
- **Arquitectura:** Monolito Modular con Arquitectura Hexagonal (Ports and Adapters).
- **Stack Tecnológico:** NestJS, TypeScript (strict mode), PostgreSQL, Docker.
- **Documento Maestro:** [proyecto.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/proyecto.md).

---

## 1. Reglas Inviolables para Todos los Agentes

1. **Prohibición de Alucinación:** Nunca inventar endpoints, respuestas de pasarelas (Treli, Mercado Pago) ni simular que una prueba pasó si no fue ejecutada contra el entorno real.
2. **Aislamiento de Dominio:** Ninguna clase ni entidad dentro de `src/core/domain/` o `src/modules/*/domain/` puede importar paquetes de `@nestjs/*`, `typeorm`, `prisma` ni bibliotecas de terceros de infraestructura.
3. **Persistencia e Idempotencia:**
   - La unicidad de despacho por suscripción y período mensual debe estar protegida a nivel de base de datos con una restricción `UNIQUE (subscription_id, period_id)`.
   - Las operaciones de webhook deben registrar llaves de idempotencia (`idempotency_key` o `event_id`) en PostgreSQL antes de procesar el pago.
4. **Ciclos de Vida Desacoplados:**
   - Un `Customer` puede poseer múltiples `Subscription`.
   - Una `Subscription` genera múltiples `PaymentOrder` y múltiples `FulfillmentOrder` (despachos).
   - Cancelar la renovación recurrente de una suscripción NO cancela ni borra despachos que ya fueron pagados y están en cola de preparación.
5. **Revisión Independiente Obligatoria:** Ningún agente puede auto-aprobar sus cambios. El agente `code-reviewer` debe inspeccionar el diff, validar cumplimiento de estándares y verificar las pruebas de QA.
6. **Seguridad y Secretos:** Cero credenciales, tokens o llaves privadas en el repositorio. Usar variables de entorno validadas con esquemas estrictos (`@nestjs/config` + `joi`/`zod`).

---

## 2. Mapa de Agentes Disponibles

Para invocar o consultar el rol de un agente específico, consulta su archivo de especificación en `.agents/agents/`:

1. `@project-orchestrator`: Tech Lead y coordinador general ([.agents/agents/project-orchestrator.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/project-orchestrator.md))
2. `@business-analyst`: Analista de negocio y criterios de aceptación ([.agents/agents/business-analyst.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/business-analyst.md))
3. `@software-architect`: Arquitecto de software hexagonal ([.agents/agents/software-architect.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/software-architect.md))
4. `@backend-engineer`: Ingeniero backend NestJS ([.agents/agents/backend-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/backend-engineer.md))
5. `@database-engineer`: Ingeniero de base de datos PostgreSQL ([.agents/agents/database-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/database-engineer.md))
6. `@payment-integration-specialist`: Especialista en pasarelas y webhooks ([.agents/agents/payment-integration-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/payment-integration-specialist.md))
7. `@subscriptions-fulfillment-specialist`: Especialista en suscripciones y despachos ([.agents/agents/subscriptions-fulfillment-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/subscriptions-fulfillment-specialist.md))
8. `@qa-test-engineer`: Ingeniero de calidad y pruebas automatizadas ([.agents/agents/qa-test-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/qa-test-engineer.md))
9. `@security-engineer`: Ingeniero de seguridad y cumplimiento ([.agents/agents/security-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/security-engineer.md))
10. `@devops-sre-engineer`: Ingeniero DevOps, Docker y SRE ([.agents/agents/devops-sre-engineer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/devops-sre-engineer.md))
11. `@code-reviewer`: Revisor independiente de código ([.agents/agents/code-reviewer.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/code-reviewer.md))
12. `@data-analytics-specialist`: Especialista en analítica y encuestas versionadas ([.agents/agents/data-analytics-specialist.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/agents/data-analytics-specialist.md))

---

## 3. Catálogo de Skills Reutilizables

Las skills están estructuradas según el estándar de Antigravity en `.agents/skills/<skill_name>/SKILL.md`:

- `nestjs-module-design`: Creación de módulos NestJS siguiendo arquitectura desacoplada.
- `typescript-quality`: Estándares de TypeScript en strict mode, narrowing y guardas de tipos.
- `hexagonal-architecture`: Patrones Ports & Adapters, inversión de dependencias y casos de uso.
- `postgres-data-modeling`: Tablas, foreign keys, índices compuestos y constraints de integridad.
- `database-migrations`: Scripts de migración up/down deterministas sin pérdida de datos.
- `payment-integrations`: Integración de Treli, Mercado Pago, firmas criptográficas y conciliación.
- `subscription-domain`: Modelado de contratos recurrentes, períodos de gracia, pausas y renovaciones.
- `fulfillment-domain`: Lógica de asignación de cajitas, corte de inventario mensual y estados de entrega.
- `shipping-integrations`: Integración con transportadoras (guías, tracking y estados de envío).
- `api-contracts`: DTOs inmutables, validación con pipes y especificación OpenAPI.
- `testing-strategy`: Suites unitarias, de integración y escenarios de concurrencia/carreras.
- `application-security`: Prevención OWASP Top 10, JWT, sanitización y protección de webhooks.
- `observability-operations`: Structured logging (Winston/Pino), correlation IDs y health checks.
- `code-review`: Protocolo de verificación estricta pre-integración.
- `analytics-data-quality`: Versionado inmutable de encuestas dinámicas y respuestas históricas.
