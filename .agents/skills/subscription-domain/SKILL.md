---
name: subscription-domain
description: >-
  Implements subscription core domain logic, lifecycle state transitions, renewals,
  pauses, plan switching, cancellations, and grace period handling.
---

# Subscription Domain Logic

## Propósito
Modelar y encapsular la lógica de negocio central de las suscripciones en el dominio: ciclos de vida, reglas de renovación periódica, pausas temporales, cambios de plan y cancelaciones, garantizando que los clientes puedan poseer múltiples suscripciones sin colisiones.

## Cuándo Utilizar Este Skill
- Al crear o modificar el agregado `Subscription` en `src/modules/subscriptions/domain/`.
- Al implementar casos de uso como `CreateSubscription`, `RenewSubscription`, `PauseSubscription`, `CancelSubscription`.
- Al calcular las fechas de corte, períodos vigentes y ventanas de cobro.

## Pasos Concretos de Ejecución
1. **Definir la Máquina de Estados de Suscripción:**
   ```text
   [PENDING_PAYMENT] ──▶ [ACTIVE] ──▶ [PAUSED] ──▶ [ACTIVE]
                            │            │
                            ├──▶ [PAST_DUE] (fallo de cobro / reintento)
                            │       │
                            ▼       ▼
                       [CANCELLED] / [EXPIRED]
   ```
2. **Modelar la Entidad `Subscription` con Métodos Ricos:**
   - Métodos en el agregado: `activate()`, `pause(durationMonths)`, `resume()`, `recordSuccessfulRenewal(periodId)`, `cancel()`.
   - Proteger invariantes: no se puede pausar una suscripción ya cancelada; no se puede renovar una suscripción en estado `CANCELLED`.
3. **Manejar Múltiples Suscripciones por Cliente:**
   - La suscripción está asociada a un `customerId`, pero cada instancia de `Subscription` es un agregado independiente con su propio identificador único `subscriptionId`.
4. **Desacoplar de Cobro y Despacho:**
   - Al renovarse exitosamente, emitir el evento de dominio `SubscriptionRenewedEvent(subscriptionId, periodId, timestamp)`.

## Restricciones y Errores a Evitar
- **NUNCA:** Cancelar despachos que ya fueron pagados cuando un cliente solicita cancelar la suscripción; la cancelación solo interrumpe los cobros futuros.
- No mutar propiedades directamente desde fuera del agregado (no setters públicos); usar métodos semánticos que validen invariantes.
- No asumir que un cliente solo tiene una suscripción activa.

## Checklist de Calidad
- [ ] La máquina de estados no permite transiciones inválidas.
- [ ] Métodos del agregado emiten eventos de dominio adecuados.
- [ ] La entidad `Subscription` está 100% aislada de NestJS y TypeORM.
- [ ] Pruebas unitarias cubren todas las transiciones posibles de estado.

## Criterios Verificables de Finalización
- Cobertura de pruebas unitarias superior al 95% en los métodos y reglas del agregado `Subscription`.
