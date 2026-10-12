---
name: code-review
description: >-
  Performs rigorous, independent code reviews, inspecting diffs for architectural
  boundary violations, strict typing, idempotency issues, test quality, and regressions.
---

# Independent Code Review Protocol

## Propósito
Establecer un proceso de revisión de código objetivo, implacable e independiente que actúe como compuerta de calidad antes de que cualquier cambio sea integrado o marcado como finalizado en el proyecto.

## Cuándo Utilizar Este Skill
- Cada vez que un agente de desarrollo (`backend-engineer`, `database-engineer`, `security-engineer`, etc.) proponga cambios o finalice una tarea.
- Antes de fusionar ramas en el control de versiones.
- Al evaluar propuestas de refactorización o cambios de arquitectura.

## Pasos Concretos de Ejecución
1. **Inspección de Límites Hexagonales:**
   - Verificar si algún archivo en `domain/` importa librerías externas o `@nestjs/*`. Si es así, **rechazar el cambio inmediatamente**.
2. **Revisión de Calidad TypeScript:**
   - Buscar ocurrencias de `any`, casts no justificados (`as unknown as T`) o deshabilitaciones de ESLint.
3. **Validación de Persistencia y Concurrencia:**
   - Si se modificó la lógica de asignación de despachos o pagos, verificar que exista protección contra concurrencia y restricción de unicidad en PostgreSQL.
4. **Inspección de Pruebas:**
   - Confirmar que los tests agregados sean significativos, no triviales, y que se hayan ejecutado con reporte de salida exitoso.
5. **Emisión de Dictamen:**
   - Generar un informe estructurado:
     - **Estado:** `APROBADO` o `CAMBIOS SOLICITADOS (BLOQUEANTE)`.
     - **Puntos Críticos:** Defectos de arquitectura, seguridad o lógica.
     - **Sugerencias Menores:** Mejoras de estilo o legibilidad.

## Restricciones y Errores a Evitar
- **NUNCA:** Aprobar un cambio sin haber inspeccionado el diff completo línea por línea.
- **NUNCA:** Permitir que el mismo autor del código apruebe su propia propuesta.
- No asumir que un código "funciona" solo porque no arroja errores sintácticos; validar casos borde y de error.

## Checklist de Calidad
- [ ] Sin violaciones de capas hexagonales.
- [ ] 0 tipos `any`.
- [ ] Tests relevantes añadidos y ejecutados en verde.
- [ ] Idempotencia asegurada en operaciones de webhook o pagos.
- [ ] Sin secretos ni credenciales en texto plano.

## Criterios Verificables de Finalización
- Reporte formal de revisión emitido con veredicto claro y justificado.
