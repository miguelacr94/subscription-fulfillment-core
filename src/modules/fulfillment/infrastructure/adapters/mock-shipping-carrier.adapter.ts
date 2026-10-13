import { Injectable } from '@nestjs/common';
import { ShippingCarrierPort, WaybillResult } from '../../domain/ports/outbound/shipping-carrier.port';

@Injectable()
export class MockShippingCarrierAdapter implements ShippingCarrierPort {
  public readonly carrierName = 'Coordinadora / Servientrega Logística';

  public async generateWaybill(
    orderId: string,
    _recipientName: string,
    _shippingAddress: string,
  ): Promise<WaybillResult> {
    const timestamp = Date.now().toString().slice(-6);
    const trackingNumber = `TRACK-${timestamp}-${orderId.slice(0, 6).toUpperCase()}`;

    return {
      carrier: this.carrierName,
      trackingNumber,
      labelUrl: `https://labels.procode.dev/waybills/${trackingNumber}.pdf`,
      estimatedDeliveryDays: 3,
    };
  }

  public async generateBulkWaybills(
    orders: Array<{ orderId: string; recipientName: string; shippingAddress: string }>,
  ): Promise<Map<string, WaybillResult>> {
    const results = new Map<string, WaybillResult>();

    for (const order of orders) {
      const waybill = await this.generateWaybill(order.orderId, order.recipientName, order.shippingAddress);
      results.set(order.orderId, waybill);
    }

    return results;
  }
}
