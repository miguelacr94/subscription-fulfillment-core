# Ejemplos Prácticos de Tareas para Probar el Sistema de Agentes

Utiliza estos 3 prompts de ejemplo para verificar el funcionamiento coordinado del equipo de agentes configurado en este repositorio.

---

## Ejemplo 1: Tarea Inicial de Setup (Fase 0)

### Prompt para el Chat de Antigravity:
```text
@project-orchestrator:
Inicia la tarea TSK-001 y TSK-002 del backlog:
1. Coordina con @devops-sre-engineer para preparar el docker-compose.yml con PostgreSQL 16.
2. Coordina con @software-architect para definir la estructura de carpetas hexagonal en src/ y el tsconfig.json con strict mode.
3. Solicita a @code-reviewer que valide la propuesta antes de crear los archivos definitivos.
Asegúrate de aplicar los skills:
- .agents/skills/nestjs-module-design/SKILL.md
- .agents/skills/typescript-quality/SKILL.md
```

### Qué deberías observar:
1. El orquestador toma el control y desglosa las subtareas.
2. El arquitecto propone la estructura modular sin dependencias directas en dominio.
3. El ingeniero de DevOps prepara la configuración de Docker.
4. El revisor inspecciona que `tsconfig.json` tenga `strict: true` y no permita `any`.

---

## Ejemplo 2: Implementación de Dominio de Suscripciones (Fase 2)

### Prompt para el Chat de Antigravity:
```text
Actúa como @subscriptions-fulfillment-specialist junto con @software-architect.
Diseña el agregado de dominio `Subscription` y sus Value Objects (`SubscriptionStatus`, `Money`, `BillingCycle`) aplicando el skill .agents/skills/subscription-domain/SKILL.md y .agents/skills/hexagonal-architecture/SKILL.md.
Restricciones obligatorias:
- La clase del agregado debe ser TypeScript pura (sin decoradores de TypeORM ni NestJS).
- Debe incluir métodos de negocio: activate(), pause(), cancel(), recordRenewal().
- Incluye pruebas unitarias ejecutadas por @qa-test-engineer.
```

### Qué deberías observar:
1. Creación de clases en `domain/` con TypeScript estricto.
2. Ausencia total de `@Entity` o librerías externas en la capa de dominio.
3. Pruebas unitarias en memoria que prueban las transiciones de estado de suscripción.

---

## Ejemplo 3: Prueba de Resistencia ante Webhooks Duplicados (Concurrencia)

### Prompt para el Chat de Antigravity:
```text
@qa-test-engineer y @payment-integration-specialist:
Revisen la regla de negocio de idempotencia en webhooks (.agents/rules/critical-business-rules.md).
Diseñen una suite de pruebas de integración que simule la recepción simultánea de 2 webhooks idénticos con el mismo `event_id` proveniente de Treli/Mercado Pago.
Verifiquen que el sistema:
1. Responda HTTP 200 en ambos casos.
2. Solo genere 1 registro de pago en PostgreSQL.
3. Solo dispare 1 evento para asignación de despacho.
Usa los skills:
- .agents/skills/payment-integrations/SKILL.md
- .agents/skills/testing-strategy/SKILL.md
```

### Qué deberías observar:
1. Simulación o diseño de la tabla `idempotency_keys` en PostgreSQL.
2. Manejo de transacciones con bloqueo o control de clave duplicada.
3. Validación de que no hay duplicación de despachos en la base de datos.
