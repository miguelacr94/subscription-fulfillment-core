---
name: testing-strategy
description: >-
  Defines and executes automated test suites across the testing pyramid: unit tests,
  integration tests with testcontainers/Postgres, webhook tests, and concurrency race-condition tests.
---

# Testing Strategy & Automated Quality Assurance

## Propósito
Asegurar la fiabilidad del backend mediante una estrategia integral de pruebas automatizadas: pruebas unitarias puras para el dominio, pruebas de integración con PostgreSQL real para adaptadores y concurrencia, y pruebas E2E para flujos críticos de suscripción.

## Cuándo Utilizar Este Skill
- Al desarrollar o modificar cualquier caso de uso, entidad, repositorio o endpoint.
- Al verificar la resistencia a condiciones de carrera en asignaciones de cajitas o webhooks.
- Al validar regresiones antes de aprobar un Pull Request o merge.

## Pasos Concretos de Ejecución
1. **Pruebas Unitarias de Dominio (Sin dependencias externas):**
   - Probar entidades y casos de uso inyectando repositorios simulados en memoria (`InMemorySubscriptionRepository`).
   - Validar invariantes de negocio: transiciones de estado, cálculo de fechas de corte, validación de reglas de negocio.
2. **Pruebas de Integración (Repositorios y Base de Datos):**
   - Ejecutar pruebas contra PostgreSQL real (usando Docker o Testcontainers).
   - Validar restricciones de clave foránea, constraints únicos (`uq_fulfillment_subscription_period`) y transacciones.
3. **Pruebas de Concurrencia y Carrera:**
   - Lanzar múltiples promesas simultáneas (`Promise.all([useCase.execute(), useCase.execute()])`) intentando asignar el mismo período a la misma suscripción.
   - Verificar que exactamente una tiene éxito y la otra es rechazada ordenadamente sin inconsistencias de datos.
4. **Pruebas End-to-End (E2E) con Supertest:**
   - Probar el flujo completo: registro -> checkout -> recepción simulada de webhook -> despacho generado.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Declarar una prueba como exitosa sin haber ejecutado el runner y comprobado el resultado verde.
- No alterar los requisitos o relajar las aserciones para forzar que los tests pasen ("greenwashing").
- No usar bases de datos SQLite en memoria para probar código que depende de comportamiento específico de PostgreSQL (constraints, jsonb, locks).

## Checklist de Calidad
- [ ] Pruebas unitarias ejecutadas y aprobadas en tiempo menor a 5 segundos.
- [ ] Pruebas de integración verifican rollback ante errores.
- [ ] Escenario de carrera probado para asignación de cajas y webhooks duplicados.
- [ ] Reporte de cobertura generado (`jest --coverage`).

## Criterios Verificables de Finalización
- Salida limpia del comando `npm run test` y `npm run test:e2e` con 0 fallos.
