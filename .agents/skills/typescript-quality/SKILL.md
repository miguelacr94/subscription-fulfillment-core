---
name: typescript-quality
description: >-
  Enforces strict TypeScript standards, type safety, exhaustive pattern matching,
  custom type guards, and zero-any policy across the entire backend codebase.
---

# TypeScript Quality Standards

## Propósito
Garantizar la máxima solidez de tipado estático, eliminando vulnerabilidades en tiempo de ejecución asociadas a tipados débiles, conversiones forzadas (`as any`) o valores nulos no controlados.

## Cuándo Utilizar Este Skill
- Al escribir cualquier archivo `.ts` en el proyecto.
- Al definir DTOs, entidades de dominio, interfaces de puertos o contratos de eventos.
- Al revisar código (`code-review`) para verificar ausencia de atajos de tipado.

## Pasos Concretos de Ejecución
1. **Configuración de Strictness:** Verificar que `tsconfig.json` mantenga activos:
   - `strict: true`
   - `noImplicitAny: true`
   - `strictNullChecks: true`
   - `noUncheckedIndexedAccess: true`
   - `exactOptionalPropertyTypes: true`
2. **Uso de Value Objects y Branded Types:**
   - Evitar tipos primitivos desnudos para identificadores críticos (`string` para IDs):
     ```typescript
     export type SubscriptionId = string & { readonly __brand: unique symbol };
     export type CustomerId = string & { readonly __brand: unique symbol };
     ```
3. **Manejo Seguro de Errores con Discriminated Unions / Result Pattern:**
   - Preferir retornos de tipo `Result<T, E>` en casos de uso de negocio en lugar de lanzar excepciones genéricas descontroladas.
4. **Guardas de Tipo Exhaustivas:**
   - Al procesar estados (`SubscriptionStatus`, `PaymentStatus`), utilizar `default: assertNever(status)` para asegurar exhaustividad en compilación.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Usar `any`. Usar `unknown` y estrechar con type guards o Zod/class-validator.
- Prohibido el uso de `as` (type assertions forzadas) salvo en tests o tras una comprobación estricta documentada.
- No desactivar reglas de ESLint o `@typescript-eslint` mediante comentarios `// eslint-disable-next-line` sin aprobación del Tech Lead.

## Checklist de Calidad
- [ ] 0 ocurrencias de `any` en los archivos nuevos o editados.
- [ ] Todos los retornos de funciones públicas tienen tipado explícito.
- [ ] Objetos opcionales manejados con optional chaining `?.` o `??` con valor por defecto seguro.
- [ ] Verificación de estados mediante enums o uniones discriminadas exhaustivas.

## Criterios Verificables de Finalización
- Ejecución limpia de `npx tsc --noEmit` sin advertencias ni errores.
- Linter sin violaciones (`npx eslint . --ext .ts`).
