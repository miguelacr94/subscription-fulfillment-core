import { PaymentProcessingConsumer, PaymentChargeMessage } from './payment-processing.consumer';
import { PaymentOrderRepositoryPort } from '../../domain/ports/outbound/payment-order-repository.port';
import { SubscriptionRepositoryPort } from '@modules/subscriptions/domain/ports/outbound/subscription-repository.port';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { PaymentOrder } from '../../domain/models/payment-order.model';
import { PaymentStatus, PaymentGatewayProvider } from '../../domain/value-objects/payment-status.vo';
import { Subscription } from '@modules/subscriptions/domain/models/subscription.model';
import { SubscriptionStatus, BillingCycle } from '@modules/subscriptions/domain/value-objects/subscription-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';

class MockPaymentOrderRepo implements PaymentOrderRepositoryPort {
  public orders: PaymentOrder[] = [];
  async save(order: PaymentOrder): Promise<void> {
    const idx = this.orders.findIndex((o) => o.id === order.id);
    if (idx >= 0) {
      this.orders[idx] = order;
    } else {
      this.orders.push(order);
    }
  }
  async findById(id: string): Promise<PaymentOrder | null> {
    return this.orders.find((o) => o.id === id) || null;
  }
  async findByExternalTransactionId(txId: string): Promise<PaymentOrder | null> {
    return this.orders.find((o) => o.externalTransactionId === txId) || null;
  }
  async findBySubscriptionId(subId: string): Promise<readonly PaymentOrder[]> {
    return this.orders.filter((o) => o.subscriptionId === subId);
  }
}

class MockSubscriptionRepo implements SubscriptionRepositoryPort {
  public subscriptions: Subscription[] = [];
  async save(sub: Subscription): Promise<void> {
    const idx = this.subscriptions.findIndex((s) => s.id === sub.id);
    if (idx >= 0) {
      this.subscriptions[idx] = sub;
    } else {
      this.subscriptions.push(sub);
    }
  }
  async findById(id: string): Promise<Subscription | null> {
    return this.subscriptions.find((s) => s.id === id) || null;
  }
  async findByCustomerId(customerId: string): Promise<readonly Subscription[]> {
    return this.subscriptions.filter((s) => s.customerId === customerId);
  }
  async findByStatus(status: SubscriptionStatus): Promise<readonly Subscription[]> {
    return this.subscriptions.filter((s) => s.status === status);
  }
}

class MockBroker implements MessageBrokerPort {
  public published: Array<{ topic: string; message: unknown }> = [];
  async publish<T>(topic: string, message: T): Promise<void> {
    this.published.push({ topic, message });
  }
  async subscribe<T>(_topic: string, _handler: (msg: T) => Promise<void>): Promise<void> {}
}

describe('PaymentProcessingConsumer (RabbitMQ Queue Worker)', () => {
  let consumer: PaymentProcessingConsumer;
  let paymentRepo: MockPaymentOrderRepo;
  let subRepo: MockSubscriptionRepo;
  let broker: MockBroker;

  beforeEach(() => {
    paymentRepo = new MockPaymentOrderRepo();
    subRepo = new MockSubscriptionRepo();
    broker = new MockBroker();

    subRepo.subscriptions.push(
      new Subscription({
        id: 'sub-test-queue-1',
        customerId: 'cust-123',
        planId: 'plan-monthly',
        status: SubscriptionStatus.PENDING_PAYMENT,
        billingCycle: BillingCycle.MONTHLY,
        price: Money.fromCents(4999, 'USD'),
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    consumer = new PaymentProcessingConsumer(broker, paymentRepo, subRepo);
  });

  it('should process payment successfully, update order to PAID, activate subscription and publish PAYMENT_SUCCEEDED', async () => {
    const message: PaymentChargeMessage = {
      subscriptionId: 'sub-test-queue-1',
      customerId: 'cust-123',
      amountCents: 4999,
      currency: 'USD',
      paymentMethodId: 'pm-1',
      gatewayCardToken: 'tok_visa_valid',
      provider: PaymentGatewayProvider.TRELI,
    };

    await consumer.handlePaymentCharge(message);

    // 1. Pago marcado como PAID
    expect(paymentRepo.orders).toHaveLength(1);
    expect(paymentRepo.orders[0]?.status).toBe(PaymentStatus.PAID);

    // 2. Suscripción activada
    const sub = await subRepo.findById('sub-test-queue-1');
    expect(sub?.status).toBe(SubscriptionStatus.ACTIVE);

    // 3. Evento publicado a la cola
    expect(broker.published).toHaveLength(1);
    expect(broker.published[0]?.topic).toBe(QUEUES.PAYMENT_SUCCEEDED);
  });

  it('should handle payment failure, mark order as FAILED, and publish PAYMENT_FAILED', async () => {
    const message: PaymentChargeMessage = {
      subscriptionId: 'sub-test-queue-1',
      customerId: 'cust-123',
      amountCents: 4999,
      currency: 'USD',
      paymentMethodId: 'pm-1',
      gatewayCardToken: 'tok_fail_card_declined',
      provider: PaymentGatewayProvider.MERCADO_PAGO,
    };

    await consumer.handlePaymentCharge(message);

    expect(paymentRepo.orders[0]?.status).toBe(PaymentStatus.FAILED);
    expect(broker.published[0]?.topic).toBe(QUEUES.PAYMENT_FAILED);
  });
});
