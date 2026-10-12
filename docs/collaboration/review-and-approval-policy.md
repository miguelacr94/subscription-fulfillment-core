# Política de Revisión y Aprobación de Código

Este documento define los criterios objetivos que el agente `@code-reviewer` y el equipo deben aplicar antes de autorizar cualquier integración de código en el proyecto.

---

## 1. Principio de Revisión Independiente
- **Separación de Funciones:** El autor de una implementación (sea desarrollador, arquitecto o líder) **no puede** dar por aprobada su propia tarea.
- La revisión debe realizarse con una postura crítica, asumiendo que el código puede contener defectos sutiles o violaciones de límites.

---

## 2. Matriz de Criterios de Aprobación (Checklist Pre-Merge)

| Dimensión | Criterio de Verificación | Condición de Rechazo Inmediato (Bloqueante) |
| :--- | :--- | :--- |
| **Arquitectura** | Las capas respetan Hexagonal: `domain` no tiene imports de `@nestjs/*`, ORMs ni HTTP. | Cualquier import externo en `domain/`. |
| **TypeScript** | Modo estricto respetado; tipado explícito en APIs públicas. | Uso de `any`, supresión de linter con `// eslint-disable` no autorizado. |
| **Persistencia** | Restricciones de unicidad y FKs presentes en PostgreSQL; migraciones con rollback. | Migración sin método `down()` funcional o sin constraint de unicidad en despachos. |
| **Idempotencia** | Webhooks y pagos validan llaves de idempotencia antes de procesar lógica. | Webhook que procesa cobros sin verificar `event_id` previo en BD. |
| **Seguridad** | Firmas HMAC verificadas con `timingSafeEqual`; sin secretos en texto plano. | Validación con `===` o strings secretos expuestos en código. |
| **Pruebas** | Pruebas unitarias y de integración ejecutadas y pasando al 100%. | Pruebas simuladas o no ejecutadas en la terminal. |
| **Concurrencia** | Manejo de condiciones de carrera mediante transacciones o locks pesimistas. | Operación de asignación de despacho sin control de concurrencia. |

---

## 3. Estados del Dictamen de Revisión

1. **APROBADO (`APPROVED`):** Cumple con el 100% de los criterios y las pruebas pasaron exitosamente. La tarea puede integrarse.
2. **CAMBIOS SOLICITADOS (`CHANGES_REQUESTED`):** Se identifican defectos bloqueantes o riesgos de regresión. Se detalla la lista de correcciones obligatorias y se regresa al agente implementador.
3. **RECHAZADO (`REJECTED`):** La propuesta contraviene principios fundamentales del proyecto (e.g. introducción injustificada de microservicios o acoplamiento masivo). Requiere rediseño del `@software-architect`.
