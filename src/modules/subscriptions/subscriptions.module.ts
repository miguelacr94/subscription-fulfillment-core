import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { CheckoutSubscriptionUseCase } from './application/use-cases/checkout-subscription.use-case';
import { RabbitMQMessageBrokerAdapter } from '@core/infrastructure/messaging/rabbitmq-message-broker.adapter';
import { Plan } from '@modules/plans/domain/models/plan.model';
import { BillingCycle, SubscriptionStatus } from './domain/value-objects/subscription-status.vo';
import { Money } from './domain/value-objects/money.vo';
import { Subscription } from './domain/models/subscription.model';
import { CustomerPaymentMethod } from '@modules/payments/domain/models/customer-payment-method.model';
import { PlanRepositoryPort } from '@modules/plans/domain/ports/outbound/plan-repository.port';
import { SubscriptionRepositoryPort } from './domain/ports/outbound/subscription-repository.port';
import { CustomerPaymentMethodRepositoryPort } from '@modules/payments/domain/ports/outbound/customer-payment-method-repository.port';

// Repositorios en memoria pre-poblados para catálogo y persistencia
class InMemoryPlanRepository implements PlanRepositoryPort {
  private plans: Plan[] = [
    new Plan({
      id: 'plan-monthly-1',
      code: 'PLAN_MONTHLY_COFFEE',
      name: 'Plan Mensual Recurrente',
      description: '1 cajita temática de café cada mes. Cancela cuando quieras.',
      billingCycle: BillingCycle.MONTHLY,
      isPrepaid: false,
      totalBoxesPerCycle: 1,
      price: Money.fromCents(4999, 'USD'),
      isActive: true,
    }),
    new Plan({
      id: 'plan-prep-quarterly-3',
      code: 'PLAN_QUARTERLY_PREPAID',
      name: 'Plan Trimestral Prepago (3 Cajitas)',
      description: '1 cobro único que cubre 3 meses de cajitas con 10% de descuento.',
      billingCycle: BillingCycle.QUARTERLY,
      isPrepaid: true,
      totalBoxesPerCycle: 3,
      price: Money.fromCents(13499, 'USD'),
      isActive: true,
    }),
    new Plan({
      id: 'plan-prep-annual-12',
      code: 'PLAN_ANNUAL_PREPAID',
      name: 'Plan Anual Prepago (12 Cajitas)',
      description: '1 cobro único que cubre el año completo (12 cajitas) con 20% de descuento.',
      billingCycle: BillingCycle.ANNUAL,
      isPrepaid: true,
      totalBoxesPerCycle: 12,
      price: Money.fromCents(47988, 'USD'),
      isActive: true,
    }),
  ];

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

class InMemorySubscriptionRepository implements SubscriptionRepositoryPort {
  private items: Subscription[] = [];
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

class InMemoryCustomerPaymentMethodRepository implements CustomerPaymentMethodRepositoryPort {
  private methods: CustomerPaymentMethod[] = [];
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

@Module({
  controllers: [SubscriptionsController],
  providers: [
    RabbitMQMessageBrokerAdapter,
    {
      provide: CheckoutSubscriptionUseCase,
      useFactory: (broker: RabbitMQMessageBrokerAdapter) => {
        return new CheckoutSubscriptionUseCase(
          new InMemorySubscriptionRepository(),
          new InMemoryPlanRepository(),
          new InMemoryCustomerPaymentMethodRepository(),
          broker,
        );
      },
      inject: [RabbitMQMessageBrokerAdapter],
    },
  ],
  exports: [CheckoutSubscriptionUseCase, RabbitMQMessageBrokerAdapter],
})
export class SubscriptionsModule {}
