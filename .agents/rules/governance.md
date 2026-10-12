# Reglas de Gobierno y Colaboración

Estas reglas se aplican a todos los agentes que intervienen en el repositorio de Procode.

## 1. Principio de Verificabilidad y Honestidad Técnica
- Ningún agente puede reportar una tarea como completada sin haber ejecutado las pruebas correspondientes y verificado su salida en consola.
- Si una prueba no pudo ser ejecutada (por falta de dependencias externas, credenciales o emuladores), el agente debe declarar explícitamente:
  `ADVERTENCIA: La prueba [X] no pudo ser ejecutada localmente debido a [motivo]. Se requiere verificación manual o mock.`
- Queda prohibido alterar requisitos o expectativas de aserción en los tests únicamente para forzar que pasen ("greenwashing").

## 2. Inmutabilidad de Decisiones y Registro de Dudas
- El plan maestro (`proyecto.md`) y los Architecture Decision Records (ADRs) son la norma suprema.
- Cualquier discrepancia o ambigüedad en la lógica de negocio (ej. políticas de reembolso exactas, corte horario de cobros) debe escribirse inmediatamente en `docs/decisions/pending-decisions.md` y solicitar aclaración del Tech Lead / Business Analyst.
- No se permiten supuestos comerciales no consensuados plasmados en código.

## 3. Revisión Independiente (Separation of Concerns)
- El autor de un cambio (sea Backend Engineer, Database Engineer o el propio Orchestrator) **no puede** aprobar su propio cambio para merge o cierre de tarea.
- El agente `code-reviewer` debe emitir un informe de revisión evaluando:
  1. Integridad arquitectónica (hexagonal).
  2. Ausencia de `any` y tipos flojos en TypeScript.
  3. Cobertura de pruebas unitarias y de integración.
  4. Seguridad y manejo de errores.
  5. Riesgo de concurrencia e idempotencia.

## 4. Gestión de Dependencias y Modificaciones Simultáneas
- No se permite que múltiples tareas modifiquen en paralelo los esquemas compartidos o las interfaces primarias del dominio sin coordinación del `project-orchestrator`.
- Todas las tareas deben desglosarse en incrementos pequeños, cohesivos y atómicos (commits/diffs trazables).
