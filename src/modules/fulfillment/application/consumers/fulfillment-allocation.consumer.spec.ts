import { FulfillmentAllocationConsumer, PaymentSucceededMessage } from './fulfillment-allocation.consumer';
import { InMemoryFulfillmentRepository } from '../../infrastructure/adapters/in-memory-fulfillment.repository';
import { InMemorySubscriptionRepository } from '@modules/subscriptions/infrastructure/adapters/in-memory-subscription.repository';
import { InMemoryPlanRepository } from '@modules/plans/infrastructure/adapters/in-memory-plan.repository';
import { RabbitMQMessageBrokerAdapter } from '@core/infrastructure/messaging/rabbitmq-message-broker.adapter';
import { Subscription } from '@modules/subscriptions/domain/models/subscription.model';
import { BillingCycle, SubscriptionStatus } from '@modules/subscriptions/domain/value-objects/subscription-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';
import { MonthlyPeriod } from '../../domain/models/monthly-period.model';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';

describe('FulfillmentAllocationConsumer', () => {
  let consumer: FulfillmentAllocationConsumer;
  let fulfillmentRepo: InMemoryFulfillmentRepository;
  let subscriptionRepo: InMemorySubscriptionRepository;
  let planRepo: InMemoryPlanRepository;
  let broker: RabbitMQMessageBrokerAdapter;

  beforeEach(() => {
    fulfillmentRepo = new InMemoryFulfillmentRepository();
    subscriptionRepo = new InMemorySubscriptionRepository();
    planRepo = new InMemoryPlanRepository();
    broker = new RabbitMQMessageBrokerAdapter();

    consumer = new FulfillmentAllocationConsumer(
      broker,
      fulfillmentRepo,
      subscriptionRepo,
      planRepo,
    );
  });

  it('debe asignar 1 cajita para plan mensual recurrente al recibir pago exitoso', async () => {
    const subscription = new Subscription({
      id: 'sub-monthly-test',
      customerId: 'cust-test-1',
      planId: 'plan-monthly-1',
      status: SubscriptionStatus.ACTIVE,
      currentPeriodId: '2026-10',
      billingCycle: BillingCycle.MONTHLY,
      price: Money.fromCents(4999, 'USD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await subscriptionRepo.save(subscription);

    const message: PaymentSucceededMessage = {
      paymentOrderId: 'pay-001',
      subscriptionId: 'sub-monthly-test',
      customerId: 'cust-test-1',
      externalTransactionId: 'ext-tx-999',
      amountCents: 4999,
      currency: 'USD',
    };

    await consumer.handlePaymentSucceeded(message);

    const fulfillments = await fulfillmentRepo.findBySubscriptionId('sub-monthly-test');
    expect(fulfillments).toHaveLength(1);
    expect(fulfillments[0]?.status).toBe(FulfillmentStatus.SCHEDULED);
    expect(fulfillments[0]?.periodId.code).toBe('2026-10');
  });

  it('debe asignar 3 cajitas en períodos consecutivos para plan trimestral prepago', async () => {
    const subscription = new Subscription({
      id: 'sub-quarterly-test',
      customerId: 'cust-test-2',
      planId: 'plan-prep-quarterly-3',
      status: SubscriptionStatus.ACTIVE,
      currentPeriodId: '2026-10',
      billingCycle: BillingCycle.QUARTERLY,
      price: Money.fromCents(13499, 'USD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await subscriptionRepo.save(subscription);

    const message: PaymentSucceededMessage = {
      paymentOrderId: 'pay-002',
      subscriptionId: 'sub-quarterly-test',
      customerId: 'cust-test-2',
      externalTransactionId: 'ext-tx-888',
      amountCents: 13499,
      currency: 'USD',
    };

    await consumer.handlePaymentSucceeded(message);

    const fulfillments = await fulfillmentRepo.findBySubscriptionId('sub-quarterly-test');
    expect(fulfillments).toHaveLength(3);

    const periods = fulfillments.map((f) => f.periodId.code).sort();
    expect(periods).toEqual(['2026-10', '2026-11', '2026-12']);
  });

  it('debe comenzar la asignación en el período siguiente si ya pasó la fecha de corte', async () => {
    // Configurar período cuya fecha de corte ya pasó
    const closedPeriod = new MonthlyPeriod({
      id: MonthlyPeriodId.create('2026-10'),
      themeTitle: 'Caja Octubre Pasada',
      cutoffDate: new Date('2020-10-20T23:59:59Z'), // fecha pasada
      shippingStartDate: new Date('2020-10-25T00:00:00Z'),
      shippingEndDate: new Date('2020-10-30T23:59:59Z'),
      isLocked: false,
    });
    consumer.setCurrentPeriod(closedPeriod);

    const subscription = new Subscription({
      id: 'sub-past-cutoff',
      customerId: 'cust-test-3',
      planId: 'plan-monthly-1',
      status: SubscriptionStatus.ACTIVE,
      currentPeriodId: '2026-10',
      billingCycle: BillingCycle.MONTHLY,
      price: Money.fromCents(4999, 'USD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await subscriptionRepo.save(subscription);

    const message: PaymentSucceededMessage = {
      paymentOrderId: 'pay-003',
      subscriptionId: 'sub-past-cutoff',
      customerId: 'cust-test-3',
      externalTransactionId: 'ext-tx-777',
      amountCents: 4999,
      currency: 'USD',
    };

    await consumer.handlePaymentSucceeded(message);

    const fulfillments = await fulfillmentRepo.findBySubscriptionId('sub-past-cutoff');
    expect(fulfillments).toHaveLength(1);
    expect(fulfillments[0]?.periodId.code).toBe('2026-11');
  });
});
