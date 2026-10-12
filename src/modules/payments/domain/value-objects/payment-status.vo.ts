export enum PaymentStatus {
  PENDING = 'PENDING',
  AUTHORIZED = 'AUTHORIZED',
  PAID = 'PAID',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum PaymentGatewayProvider {
  TRELI = 'TRELI',
  MERCADO_PAGO = 'MERCADO_PAGO',
}
