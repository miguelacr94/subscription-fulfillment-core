import { ProcessDueRenewalsUseCase } from './process-due-renewals.use-case';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';
import { CustomerPaymentMethodRepositoryPort } from '@modules/payments/domain/ports/outbound/customer-payment-method-repository.port';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { Subscription } from '../../domain/models/subscription.model';
import { SubscriptionStatus, BillingCycle } from '../../domain/value-objects/subscription-status.vo';
import { Money } from '../../domain/value-objects/money.vo';
import { CustomerPaymentMethod } from '@modules/payments/domain/models/customer-payment-method.model';
import { PaymentGatewayProvider } from '@modules/payments/domain/value-objects/payment-status.vo';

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

class MockPaymentMethodRepo implements CustomerPaymentMethodRepositoryPort {
  public methods: CustomerPaymentMethod[] = [];
  async save(m: CustomerPaymentMethod): Promise<void> {
    this.methods.push(m);
  }
  async findById(id: string): Promise<CustomerPaymentMethod | null> {
    return this.methods.find((m) => m.id === id) || null;
  }
  async findDefaultByCustomerId(customerId: string): Promise<CustomerPaymentMethod | null> {
    return this.methods.find((m) => m.customerId === customerId && m.isDefault) || null;
  }
  async findAllByCustomerId(customerId: string): Promise<readonly CustomerPaymentMethod[]> {
    return this.methods.filter((m) => m.customerId === customerId);
  }
}

class MockBroker implements MessageBrokerPort {
  public published: Array<{ topic: string; message: unknown }> = [];
  async publish<T>(topic: string, message: T): Promise<void> {
    this.published.push({ topic, message });
  }
  async subscribe<T>(_topic: string, _handler: (msg: T) => Promise<void>): Promise<void> {}
}

describe('ProcessDueRenewalsUseCase', () => {
  let useCase: ProcessDueRenewalsUseCase;
  let subRepo: MockSubscriptionRepo;
  let methodRepo: MockPaymentMethodRepo;
  let broker: MockBroker;

  beforeEach(() => {
    subRepo = new MockSubscriptionRepo();
    methodRepo = new MockPaymentMethodRepo();
    broker = new MockBroker();

    useCase = new ProcessDueRenewalsUseCase(subRepo, methodRepo, broker);
  });

  it('should find active subscriptions and enqueue recurring charge jobs into RabbitMQ queue', async () => {
    // Suscripción activa
    subRepo.subscriptions.push(
      new Subscription({
        id: 'sub-renew-1',
        customerId: 'cust-10',
        planId: 'plan-coffee-box',
        status: SubscriptionStatus.ACTIVE,
        billingCycle: BillingCycle.MONTHLY,
        price: Money.fromCents(3500, 'USD'),
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    // Tarjeta guardada en bóveda
    methodRepo.methods.push(
      new CustomerPaymentMethod({
        id: 'pm-10',
        customerId: 'cust-10',
        provider: PaymentGatewayProvider.TRELI,
        gatewayCardToken: 'tok_card_valid',
        cardBrand: 'VISA',
        last4: '1111',
        expMonth: 12,
        expYear: 2029,
        isDefault: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    const result = await useCase.execute();

    expect(result.processedCount).toBe(1);
    expect(result.enqueuedJobsCount).toBe(1);
    expect(broker.published).toHaveLength(1);
    expect(broker.published[0]?.topic).toBe(QUEUES.PAYMENT_CHARGE_REQUESTED);
  });

  it('should mark subscription as PAST_DUE if no valid payment method exists', async () => {
    subRepo.subscriptions.push(
      new Subscription({
        id: 'sub-renew-no-card',
        customerId: 'cust-20',
        planId: 'plan-coffee-box',
        status: SubscriptionStatus.ACTIVE,
        billingCycle: BillingCycle.MONTHLY,
        price: Money.fromCents(3500, 'USD'),
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    const result = await useCase.execute();

    expect(result.enqueuedJobsCount).toBe(0);
    const sub = await subRepo.findById('sub-renew-no-card');
    expect(sub?.status).toBe(SubscriptionStatus.PAST_DUE);
  });
});
