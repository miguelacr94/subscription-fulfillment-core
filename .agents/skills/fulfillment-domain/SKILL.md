---
name: fulfillment-domain
description: >-
  Manages monthly box allocation, fulfillment order lifecycle, warehouse packing
  cutoffs, delivery scheduling, and multi-box concurrency safeguards.
---

# Fulfillment & Monthly Box Allocation Domain

## Propósito
Controlar el ciclo de vida del despacho físico de las cajitas mensuales: asignación de cajas a períodos del calendario (ej. Noviembre 2026), preparación en bodega, corte de inventario y generación de despachos sin duplicados.

## Cuándo Utilizar Este Skill
- Al diseñar o modificar la entidad `FulfillmentOrder` y el servicio de calendario mensual de cajas.
- Al implementar el caso de uso `AllocateBoxToPeriod` o `TransitionFulfillmentStatus`.
- Al generar los reportes y cortes de preparación para bodega y empaque.

## Pasos Concretos de Ejecución
1. **Definir el Calendario Mensual de Cajitas:**
   - Cada caja corresponde a un `MonthlyPeriod` con atributos: `id`, `code` (ej: `2026-11`), `cutoffDate` (fecha máxima para entrar en el empaque del mes), `shippingStartDate`, `shippingEndDate`.
2. **Ciclo de Vida de `FulfillmentOrder`:**
   ```text
   [PENDING_ALLOCATION] ──▶ [SCHEDULED] ──▶ [IN_PREPARATION] ──▶ [SHIPPED] ──▶ [DELIVERED]
                                                                      │
                                                                      ▼
                                                                  [RETURNED] / [INCIDENT]
   ```
3. **Asignación Concurrente y Transaccional:**
   - La asignación de una caja a una suscripción debe verificar que no exista ya un registro para el par `(subscriptionId, periodId)`.
   - Realizar la inserción asegurando que capture posibles excepciones de clave única de PostgreSQL (`uq_fulfillment_subscription_period`) para manejar carreras con elegancia.
4. **Corte Mensual (Cutoff Logic):**
   - Si una suscripción se paga después de la fecha de corte del mes en curso, la asignación automática debe programarse para el siguiente período mensual disponible.

## Restricciones y Errores a Evitar
- **ERROR CRÍTICO A EVITAR:** Calcular el siguiente período de despacho consultando el último despacho global del cliente; un cliente con dos suscripciones independientes tendrá desfases si no se evalúa cada suscripción de manera aislada.
- No permitir despachar cajas sin una orden de pago asociada y validada.
- No modificar el período de una orden de despacho una vez que ha entrado al estado `IN_PREPARATION`.

## Checklist de Calidad
- [ ] La entidad `FulfillmentOrder` está vinculada a `subscription_id` y `period_id`.
- [ ] Se contempla la fecha de corte (`cutoffDate`) para derivar el período correspondiente.
- [ ] La máquina de estados impide transiciones no autorizadas.
- [ ] Pruebas unitarias simulan suscripciones simultáneas del mismo cliente sin cruce de datos.

## Criterios Verificables de Finalización
- Pruebas unitarias y de integración que validen el rechazo de duplicados ante dos intentos de asignación del mismo período a la misma suscripción.

## Referencias Locales
- Reglas de negocio: [.agents/rules/critical-business-rules.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/critical-business-rules.md)
