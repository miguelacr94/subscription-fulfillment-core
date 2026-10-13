import { Module } from '@nestjs/common';
import { InMemoryFulfillmentRepository } from './infrastructure/adapters/in-memory-fulfillment.repository';
import { MockShippingCarrierAdapter } from './infrastructure/adapters/mock-shipping-carrier.adapter';
import { WarehouseOperationsService } from './application/services/warehouse-operations.service';
import { FulfillmentAllocationConsumer } from './application/consumers/fulfillment-allocation.consumer';
import { AllocateMonthlyBoxUseCase } from './application/use-cases/allocate-monthly-box.use-case';
import { RabbitMQMessageBrokerAdapter } from '@core/infrastructure/messaging/rabbitmq-message-broker.adapter';
import { InMemorySubscriptionRepository } from '@modules/subscriptions/infrastructure/adapters/in-memory-subscription.repository';
import { InMemoryPlanRepository } from '@modules/plans/infrastructure/adapters/in-memory-plan.repository';
import { InMemoryCustomerRepository } from '@modules/customers/infrastructure/adapters/in-memory-customer.repository';
import { InMemorySurveyRepository } from '@modules/surveys/infrastructure/adapters/in-memory-survey.repository';

@Module({
  providers: [
    RabbitMQMessageBrokerAdapter,
    InMemoryFulfillmentRepository,
    MockShippingCarrierAdapter,
    InMemorySubscriptionRepository,
    InMemoryPlanRepository,
    InMemoryCustomerRepository,
    InMemorySurveyRepository,
    {
      provide: AllocateMonthlyBoxUseCase,
      useFactory: (repo: InMemoryFulfillmentRepository) => {
        return new AllocateMonthlyBoxUseCase(repo);
      },
      inject: [InMemoryFulfillmentRepository],
    },
    {
      provide: WarehouseOperationsService,
      useFactory: (
        fulfillmentRepo: InMemoryFulfillmentRepository,
        carrierAdapter: MockShippingCarrierAdapter,
        customerRepo: InMemoryCustomerRepository,
        surveyRepo: InMemorySurveyRepository,
      ) => {
        return new WarehouseOperationsService(
          fulfillmentRepo,
          carrierAdapter,
          customerRepo,
          surveyRepo,
        );
      },
      inject: [
        InMemoryFulfillmentRepository,
        MockShippingCarrierAdapter,
        InMemoryCustomerRepository,
        InMemorySurveyRepository,
      ],
    },
    {
      provide: FulfillmentAllocationConsumer,
      useFactory: (
        broker: RabbitMQMessageBrokerAdapter,
        fulfillmentRepo: InMemoryFulfillmentRepository,
        subscriptionRepo: InMemorySubscriptionRepository,
        planRepo: InMemoryPlanRepository,
      ) => {
        return new FulfillmentAllocationConsumer(
          broker,
          fulfillmentRepo,
          subscriptionRepo,
          planRepo,
        );
      },
      inject: [
        RabbitMQMessageBrokerAdapter,
        InMemoryFulfillmentRepository,
        InMemorySubscriptionRepository,
        InMemoryPlanRepository,
      ],
    },
  ],
  exports: [
    InMemoryFulfillmentRepository,
    MockShippingCarrierAdapter,
    WarehouseOperationsService,
    FulfillmentAllocationConsumer,
    AllocateMonthlyBoxUseCase,
  ],
})
export class FulfillmentModule {}
