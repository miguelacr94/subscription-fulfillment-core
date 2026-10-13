import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';
import { CustomerPaymentMethodRepositoryPort } from '@modules/payments/domain/ports/outbound/customer-payment-method-repository.port';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { SubscriptionStatus } from '../../domain/value-objects/subscription-status.vo';
import { v4 as uuidv4 } from 'uuid';

export interface ProcessRenewalsSummary {
  readonly processedCount: number;
  readonly enqueuedJobsCount: number;
}

export class ProcessDueRenewalsUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepositoryPort,
    private readonly paymentMethodRepo: CustomerPaymentMethodRepositoryPort,
    private readonly messageBroker: MessageBrokerPort,
  ) {}

  public async execute(): Promise<ProcessRenewalsSummary> {
    // Buscar suscripciones activas
    const activeSubs = await this.subscriptionRepo.findByStatus(SubscriptionStatus.ACTIVE);
    let enqueuedJobsCount = 0;

    for (const sub of activeSubs) {
      const defaultPaymentMethod = await this.paymentMethodRepo.findDefaultByCustomerId(sub.customerId);

      if (defaultPaymentMethod && !defaultPaymentMethod.isExpired()) {
        const jobId = uuidv4();

        // Encolar trabajo de cobro recurrente para ejecución en segundo plano
        await this.messageBroker.publish(QUEUES.PAYMENT_CHARGE_REQUESTED, {
          jobId,
          subscriptionId: sub.id,
          customerId: sub.customerId,
          amountCents: sub.price.amountInCents,
          currency: sub.price.currency,
          paymentMethodId: defaultPaymentMethod.id,
          gatewayCardToken: defaultPaymentMethod.gatewayCardToken,
          provider: defaultPaymentMethod.provider,
          isRecurringRenewal: true,
          scheduledAt: new Date().toISOString(),
        });

        enqueuedJobsCount++;
      } else {
        // Si no hay tarjeta válida, pasa a PAST_DUE
        sub.markPastDue();
        await this.subscriptionRepo.save(sub);
      }
    }

    return {
      processedCount: activeSubs.length,
      enqueuedJobsCount,
    };
  }
}
