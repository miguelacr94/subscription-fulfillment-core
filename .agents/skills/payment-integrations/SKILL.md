---
name: payment-integrations
description: >-
  Implements and manages payment gateway adapters (Treli, Mercado Pago), webhook
  verification, idempotency enforcement, state transitions, and payment reconciliation.
---

# Payment Integrations (Treli, Mercado Pago)

## Propósito
Integrar y desacoplar pasarelas de pago recurrentes y checkout, gestionando de forma segura la tokenización, el cobro de suscripciones, la recepción asíncrona de webhooks con idempotencia y la conciliación bancaria/financiera.

## Cuándo Utilizar Este Skill
- Al implementar o actualizar adaptadores secundarios de pasarelas de pago (`TreliPaymentAdapter`, `MercadoPagoPaymentAdapter`).
- Al procesar webhooks de eventos de cobro (`payment.succeeded`, `payment.failed`, `subscription.cancelled`).
- Al diseñar mecanismos de reintentos y conciliación periódica.

## Pasos Concretos de Ejecución
1. **Definir el Puerto en Dominio (`domain/ports/outbound/payment-gateway.port.ts`):**
   ```typescript
   export interface PaymentGatewayPort {
     createCustomer(customer: Customer): Promise<ExternalCustomerRef>;
     createSubscription(plan: Plan, customerRef: ExternalCustomerRef, paymentMethodToken: string): Promise<ExternalSubscriptionResult>;
     chargeRecurringPayment(subscriptionRef: string, amount: Money): Promise<PaymentTransactionResult>;
     cancelSubscription(subscriptionRef: string): Promise<void>;
   }
   ```
2. **Implementar Adaptadores de Infraestructura:**
   - Crear adaptadores que traduzcan las peticiones internas a las APIs oficiales de Treli o Mercado Pago.
   - Verificar la documentación oficial de cada proveedor antes de codificar campos o endpoints.
3. **Manejar Webhooks con Idempotencia Estricta:**
   - Extraer el identificador único del evento (`event_id` o `transaction_id`).
   - Consultar la tabla de idempotencia en BD dentro de una transacción. Si ya existe, retornar HTTP 200 inmediatamente.
   - Si es nuevo, registrar el evento, verificar la firma HMAC con el secret configurado y procesar el cambio de estado de la orden de pago.
4. **Desacoplar Estado de Pago y de Suscripción:**
   - El pago (`PaymentOrder`) tiene su propio estado (`PAID`, `FAILED`, `PENDING`).
   - El resultado del pago genera un evento de dominio (`PaymentSucceededEvent`) que es escuchado por el módulo de suscripciones y despachos para activar el período correspondiente.

## Restricciones y Errores a Evitar
- **ESTRICTAMENTE PROHIBIDO:** Confiar en el frontend o en llamadas del cliente web como comprobante de pago exitoso. El pago solo es válido cuando el backend lo confirma vía webhook verificado o llamada server-to-server.
- **NUNCA:** Almacenar números de tarjeta completos (PAN) ni códigos CVV en nuestra base de datos (cumplimiento PCI-DSS). Únicamente almacenar tokens provistos por la pasarela.
- No asumir que los webhooks llegan en orden cronológico perfecto. Validar timestamps y estados previos.

## Checklist de Calidad
- [ ] Verificación de firma criptográfica HMAC en el controlador de webhooks.
- [ ] Registro de idempotency key en base de datos antes de procesar el evento.
- [ ] Separación completa entre la entidad `PaymentOrder` y `Subscription`.
- [ ] Manejo explícito de pagos fallidos y reintentos (dunning logic).

## Criterios Verificables de Finalización
- Pruebas unitarias de adaptadores con payloads reales y simulados.
- Pruebas de integración de webhook demostrando que un segundo envío con el mismo `event_id` no genera duplicados de pago ni de despachos.

## Referencias Locales
- Reglas de negocio: [.agents/rules/critical-business-rules.md](file:///Users/miguelacontreras/Desktop/Desarrollo/MiguelAcr/Procode/.agents/rules/critical-business-rules.md)
