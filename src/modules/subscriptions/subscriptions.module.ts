import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { CheckoutSubscriptionUseCase } from './application/use-cases/checkout-subscription.use-case';
import { PauseSubscriptionUseCase } from './application/use-cases/pause-subscription.use-case';
import { ResumeSubscriptionUseCase } from './application/use-cases/resume-subscription.use-case';
import { CancelSubscriptionUseCase } from './application/use-cases/cancel-subscription.use-case';
import { ProcessDueRenewalsUseCase } from './application/use-cases/process-due-renewals.use-case';
import { RabbitMQMessageBrokerAdapter } from '@core/infrastructure/messaging/rabbitmq-message-broker.adapter';
import { InMemorySubscriptionRepository } from './infrastructure/adapters/in-memory-subscription.repository';
import { InMemoryPlanRepository } from '@modules/plans/infrastructure/adapters/in-memory-plan.repository';
import { InMemoryCustomerPaymentMethodRepository } from '@modules/payments/infrastructure/adapters/in-memory-customer-payment-method.repository';

@Module({
  controllers: [SubscriptionsController],
  providers: [
    RabbitMQMessageBrokerAdapter,
    InMemorySubscriptionRepository,
    InMemoryPlanRepository,
    InMemoryCustomerPaymentMethodRepository,
    {
      provide: CheckoutSubscriptionUseCase,
      useFactory: (
        subRepo: InMemorySubscriptionRepository,
        planRepo: InMemoryPlanRepository,
        pmRepo: InMemoryCustomerPaymentMethodRepository,
        broker: RabbitMQMessageBrokerAdapter,
      ) => {
        return new CheckoutSubscriptionUseCase(subRepo, planRepo, pmRepo, broker);
      },
      inject: [
        InMemorySubscriptionRepository,
        InMemoryPlanRepository,
        InMemoryCustomerPaymentMethodRepository,
        RabbitMQMessageBrokerAdapter,
      ],
    },
    {
      provide: PauseSubscriptionUseCase,
      useFactory: (subRepo: InMemorySubscriptionRepository) => {
        return new PauseSubscriptionUseCase(subRepo);
      },
      inject: [InMemorySubscriptionRepository],
    },
    {
      provide: ResumeSubscriptionUseCase,
      useFactory: (subRepo: InMemorySubscriptionRepository) => {
        return new ResumeSubscriptionUseCase(subRepo);
      },
      inject: [InMemorySubscriptionRepository],
    },
    {
      provide: CancelSubscriptionUseCase,
      useFactory: (subRepo: InMemorySubscriptionRepository) => {
        return new CancelSubscriptionUseCase(subRepo);
      },
      inject: [InMemorySubscriptionRepository],
    },
    {
      provide: ProcessDueRenewalsUseCase,
      useFactory: (
        subRepo: InMemorySubscriptionRepository,
        pmRepo: InMemoryCustomerPaymentMethodRepository,
        broker: RabbitMQMessageBrokerAdapter,
      ) => {
        return new ProcessDueRenewalsUseCase(subRepo, pmRepo, broker);
      },
      inject: [
        InMemorySubscriptionRepository,
        InMemoryCustomerPaymentMethodRepository,
        RabbitMQMessageBrokerAdapter,
      ],
    },
  ],
  exports: [
    InMemorySubscriptionRepository,
    InMemoryPlanRepository,
    CheckoutSubscriptionUseCase,
    PauseSubscriptionUseCase,
    ResumeSubscriptionUseCase,
    CancelSubscriptionUseCase,
    ProcessDueRenewalsUseCase,
    RabbitMQMessageBrokerAdapter,
  ],
})
export class SubscriptionsModule {}
