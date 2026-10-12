# Guía de Instalación y Uso del Sistema de Agentes

Esta guía explica cómo interactuar con el equipo de agentes de Inteligencia Artificial configurado para el proyecto Procode dentro del entorno **Google Antigravity (Antigravity IDE / Antigravity 2.0 / `agy` CLI)**.

---

## 1. Detección y Carga de Configuraciones

Antigravity detecta y activa automáticamente las personalizaciones del proyecto a través de:
- **Directorio de Personalizaciones:** `.agents/`
- **Reglas del Proyecto:** `GEMINI.md`, `AGENTS.md` y `.agents/rules/*.md`. Se inyectan en el contexto para gobernar las decisiones y restricciones.
- **Skills Reutilizables:** `.agents/skills/<skill_name>/SKILL.md` con progressive disclosure. El agente lee las descripciones y activa la habilidad adecuada cuando la tarea lo requiere.
- **Registro de Habilidades:** `.agents/skills.json` declara formalmente la ruta de búsqueda de las 15 habilidades del proyecto.
- **Definiciones de Agentes:** `.agents/agents/<nombre>.md` detalla responsabilidades, límites y contratos de los 12 roles especializados.

---

## 2. Cómo Invocar a Cada Agente

En Antigravity existen 3 formas principales de operar con los roles:

### Método A: Invocación Contextual en el Prompt Principal (Recomendado)
Puedes solicitar directamente al asistente que asuma o coordine un rol específico haciendo referencia a su archivo:
```text
Actúa como @.agents/agents/backend-engineer.md y utiliza el skill @.agents/skills/hexagonal-architecture/SKILL.md para implementar el caso de uso CreateSubscriptionUseCase.
```
O simplemente indicando su identificador:
```text
Como @project-orchestrator, desglosa la tarea TSK-001 del backlog y coordina su ejecución con @backend-engineer y @qa-test-engineer.
```

### Método B: Uso del Orquestador como Punto Único de Entrada
Para flujos completos, delega la tarea directamente al líder técnico:
```text
@project-orchestrator: Toma la tarea TSK-203 (Controlador de webhooks de pago con verificación HMAC e idempotencia) y ejecuta el pipeline completo de coordinación.
```
El orquestador invocará internamente los criterios del `@business-analyst`, la arquitectura del `@software-architect`, la implementación de `@payment-integration-specialist`, los tests de `@qa-test-engineer` y la auditoría del `@code-reviewer`.

### Método C: Ejecución vía Antigravity CLI (`agy`) o Subagents
Si ejecutas tareas mediante terminal o subagentes autónomos:
```bash
agy "Sigue las reglas en AGENTS.md y asume el rol de @database-engineer para diseñar la migración de monthly_periods"
```

---

## 3. Cómo Utilizar los Skills Reutilizables

Los skills se activan bajo demanda (progressive disclosure). Para forzar o sugerir el uso de un skill específico, puedes mencionarlo explícitamente:

- Para crear o estructurar un módulo NestJS:
  `Aplica el skill .agents/skills/nestjs-module-design/SKILL.md`
- Para modelar esquemas o resolver carreras en PostgreSQL:
  `Consulta el skill .agents/skills/postgres-data-modeling/SKILL.md`
- Para webhooks e idempotencia de pagos:
  `Usa las directrices del skill .agents/skills/payment-integrations/SKILL.md`
- Para verificar calidad antes de finalizar:
  `Aplica el checklist del skill .agents/skills/code-review/SKILL.md`

---

## 4. Comandos Slash Útiles en Antigravity

- `/plan`: Genera un plan paso a paso estructurado antes de comenzar a escribir código.
- `/grill-me`: Inicia una sesión de preguntas del agente hacia ti para clarificar decisiones comerciales pendientes.
- `/goal`: Ejecuta una tarea larga o compleja garantizando que no se detenga hasta completar todos los criterios de aceptación.
