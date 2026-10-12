import { PaymentOrder } from '../../models/payment-order.model';

export interface PaymentOrderRepositoryPort {
  save(paymentOrder: PaymentOrder): Promise<void>;
  findById(id: string): Promise<PaymentOrder | null>;
  findByExternalTransactionId(transactionId: string): Promise<PaymentOrder | null>;
  findBySubscriptionId(subscriptionId: string): Promise<readonly PaymentOrder[]>;
}
