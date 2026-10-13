export interface WaybillResult {
  readonly carrier: string;
  readonly trackingNumber: string;
  readonly labelUrl?: string;
  readonly estimatedDeliveryDays: number;
}

export interface ShippingCarrierPort {
  readonly carrierName: string;
  generateWaybill(
    orderId: string,
    recipientName: string,
    shippingAddress: string,
  ): Promise<WaybillResult>;
  generateBulkWaybills(
    orders: Array<{ orderId: string; recipientName: string; shippingAddress: string }>,
  ): Promise<Map<string, WaybillResult>>;
}
