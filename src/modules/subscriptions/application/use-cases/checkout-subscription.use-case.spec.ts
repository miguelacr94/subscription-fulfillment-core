import { CheckoutSubscriptionUseCase } from './checkout-subscription.use-case';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';
import { PlanRepositoryPort } from '@modules/plans/domain/ports/outbound/plan-repository.port';
import { CustomerPaymentMethodRepositoryPort } from '@modules/payments/domain/ports/outbound/customer-payment-method-repository.port';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { Plan } from '@modules/plans/domain/models/plan.model';
import { BillingCycle, SubscriptionStatus } from '../../domain/value-objects/subscription-status.vo';
import { Money } from '../../domain/value-objects/money.vo';
import { Subscription } from '../../domain/models/subscription.model';
import { CustomerPaymentMethod } from '@modules/payments/domain/models/customer-payment-method.model';
import { PaymentGatewayProvider } from '@modules/payments/domain/value-objects/payment-status.vo';

class MockSubscriptionRepo implements SubscriptionRepositoryPort {
  public items: Subscription[] = [];
  async save(sub: Subscription): Promise<void> {
    this.items.push(sub);
  }
  async findById(id: string): Promise<Subscription | null> {
    return this.items.find((s) => s.id === id) || null;
  }
  async findByCustomerId(customerId: string): Promise<readonly Subscription[]> {
    return this.items.filter((s) => s.customerId === customerId);
  }
  async findByStatus(status: SubscriptionStatus): Promise<readonly Subscription[]> {
    return this.items.filter((s) => s.status === status);
  }
}

class MockPlanRepo implements PlanRepositoryPort {
  public plans: Plan[] = [];
  async save(plan: Plan): Promise<void> {
    this.plans.push(plan);
  }
  async findById(id: string): Promise<Plan | null> {
    return this.plans.find((p) => p.id === id) || null;
  }
  async findByCode(code: string): Promise<Plan | null> {
    return this.plans.find((p) => p.code === code) || null;
  }
  async findActivePlans(): Promise<readonly Plan[]> {
    return this.plans.filter((p) => p.isActive);
  }
}

class MockPaymentMethodRepo implements CustomerPaymentMethodRepositoryPort {
  public methods: CustomerPaymentMethod[] = [];
  async save(method: CustomerPaymentMethod): Promise<void> {
    this.methods.push(method);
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

class MockMessageBroker implements MessageBrokerPort {
  public published: Array<{ topic: string; message: unknown }> = [];
  async publish<T>(topic: string, message: T): Promise<void> {
    this.published.push({ topic, message });
  }
  async subscribe<T>(_topic: string, _handler: (msg: T) => Promise<void>): Promise<void> {}
}

describe('CheckoutSubscriptionUseCase with RabbitMQ Message Queuing', () => {
  let useCase: CheckoutSubscriptionUseCase;
  let subRepo: MockSubscriptionRepo;
  let planRepo: MockPlanRepo;
  let methodRepo: MockPaymentMethodRepo;
  let broker: MockMessageBroker;

  const samplePlan = new Plan({
    id: 'plan-prep-annual-12',
    code: 'ANNUAL_COFFEE_BOX',
    name: 'Plan Anual Prepago (12 Cajitas de Café)',
    description: '12 cajitas mensuales con descuento del 20%',
    billingCycle: BillingCycle.ANNUAL,
    isPrepaid: true,
    totalBoxesPerCycle: 12,
    price: Money.fromCents(47988, 'USD'), // $479.88 USD
    isActive: true,
  });

  beforeEach(() => {
    subRepo = new MockSubscriptionRepo();
    planRepo = new MockPlanRepo();
    methodRepo = new MockPaymentMethodRepo();
    broker = new MockMessageBroker();

    planRepo.plans.push(samplePlan);

    useCase = new CheckoutSubscriptionUseCase(subRepo, planRepo, methodRepo, broker);
  });

  it('should create subscription in PENDING_PAYMENT and enqueue charge request into RabbitMQ queue', async () => {
    const result = await useCase.execute({
      customerId: 'cust-xyz-99',
      planId: 'plan-prep-annual-12',
      paymentMethod: {
        provider: PaymentGatewayProvider.TRELI,
        gatewayCardToken: 'tok_visa_valid_token_2026',
        cardBrand: 'VISA',
        last4: '4242',
        expMonth: 12,
        expYear: 2028,
      },
    });

    expect(result.isSuccess).toBe(true);
    const output = result.getValue();

    expect(output.status).toBe(SubscriptionStatus.PENDING_PAYMENT);
    expect(output.isQueuedForAsyncProcessing).toBe(true);
    expect(output.priceUsd).toBe(479.88);

    // Verificar persistencia de tarjeta en bóveda
    expect(methodRepo.methods).toHaveLength(1);
    expect(methodRepo.methods[0]?.last4).toBe('4242');

    // Verificar encolado en RabbitMQ
    expect(broker.published).toHaveLength(1);
    expect(broker.published[0]?.topic).toBe(QUEUES.PAYMENT_CHARGE_REQUESTED);
  });

  it('should fail with PLAN_NOT_FOUND when plan does not exist', async () => {
    const result = await useCase.execute({
      customerId: 'cust-xyz-99',
      planId: 'non-existing-plan',
      paymentMethod: {
        provider: PaymentGatewayProvider.MERCADO_PAGO,
        gatewayCardToken: 'tok_mp_test',
        cardBrand: 'MASTERCARD',
        last4: '5555',
        expMonth: 10,
        expYear: 2027,
      },
    });

    expect(result.isSuccess).toBe(false);
    expect(result.error?.errorCode).toBe('PLAN_NOT_FOUND');
  });
});
