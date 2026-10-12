import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';
import { PaymentGatewayProvider } from '../../value-objects/payment-status.vo';

export interface ChargeCardRequest {
  readonly customerId: string;
  readonly amount: Money;
  readonly paymentMethodToken: string;
  readonly description: string;
  readonly idempotencyKey: string;
}

export interface ChargeCardResult {
  readonly success: boolean;
  readonly transactionId: string;
  readonly provider: PaymentGatewayProvider;
  readonly errorMessage?: string;
  readonly rawResponse?: unknown;
}

export interface PaymentGatewayPort {
  readonly provider: PaymentGatewayProvider;
  chargeRecurring(request: ChargeCardRequest): Promise<ChargeCardResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
}
