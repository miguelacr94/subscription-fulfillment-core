---
name: shipping-integrations
description: >-
  Designs and implements shipping carrier adapters, tracking number generation,
  shipping label dispatching, and delivery status webhook handlers.
---

# Shipping Carrier Integrations

## Propósito
Abstraer la comunicación con empresas transportadoras y operadores logísticos, gestionando la generación de guías de despacho, cálculo de costos de envío, tracking de entregas y actualización de estados mediante puertos y adaptadores.

## Cuándo Utilizar Este Skill
- Al integrar un nuevo proveedor logístico o transportadora local.
- Al implementar el puerto `ShippingCarrierPort` y sus adaptadores.
- Al procesar webhooks de actualización de tracking emitidos por transportadoras.

## Pasos Concretos de Ejecución
1. **Definir el Puerto en Dominio (`ShippingCarrierPort`):**
   ```typescript
   export interface ShippingCarrierPort {
     generateWaybill(order: FulfillmentOrder, address: ShippingAddress): Promise<WaybillResult>;
     getTrackingStatus(trackingNumber: string): Promise<CarrierTrackingUpdate>;
     cancelShipment(trackingNumber: string): Promise<void>;
   }
   ```
2. **Implementar Adaptadores de Transportadora (`infrastructure/adapters/secondary/`):**
   - Traducir las direcciones y dimensiones de la caja al payload específico de la API de la transportadora.
   - Manejar timeouts, reintentos con backoff exponencial y fallbacks ante caídas de la API del operador.
3. **Mapeo de Estados de Envío:**
   - Estandarizar los estados del operador a los estados internos del dominio: `DISPATCHED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `FAILED_ATTEMPT`.
4. **Recepción de Tracking Webhooks:**
   - Exponer un controlador en infraestructura que valide firmas del carrier y actualice el `FulfillmentOrder` correspondiente.

## Restricciones y Errores a Evitar
- No acoplar el módulo de fulfillment a los códigos de error propietarios de una transportadora concreta.
- Validar rigurosamente los datos de la dirección antes de enviarlos a la API del transportador para evitar rechazos en lote.

## Checklist de Calidad
- [ ] El puerto `ShippingCarrierPort` es agnóstico a la transportadora concreta.
- [ ] Se contemplan reintentos automáticos para APIs de transportadoras con alta latencia.
- [ ] Los números de guía (`tracking_number`) se almacenan indexados en la base de datos.

## Criterios Verificables de Finalización
- Tests de integración con mocks HTTP que certifiquen el correcto mapeo de eventos de tracking a cambios de estado en `FulfillmentOrder`.
