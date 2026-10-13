import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';

export class CancelSubscriptionException extends DomainException {
  public readonly errorCode = 'CANCEL_SUBSCRIPTION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface CancelSubscriptionInput {
  subscriptionId: string;
  customerId: string;
  reason?: string;
}

export interface CancelSubscriptionOutput {
  subscriptionId: string;
  status: string;
  cancelledAt: Date;
  notice: string;
}

export class CancelSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepositoryPort) {}

  public async execute(
    input: CancelSubscriptionInput,
  ): Promise<Result<CancelSubscriptionOutput, DomainException>> {
    const subscription = await this.subscriptionRepo.findById(input.subscriptionId);
    if (!subscription) {
      return Result.fail(
        new CancelSubscriptionException(`Suscripción "${input.subscriptionId}" no encontrada.`),
      );
    }

    if (subscription.customerId !== input.customerId) {
      return Result.fail(
        new CancelSubscriptionException('La suscripción no pertenece al cliente autenticado.'),
      );
    }

    try {
      subscription.cancel(input.reason);
      await this.subscriptionRepo.save(subscription);

      return Result.ok({
        subscriptionId: subscription.id,
        status: subscription.status,
        cancelledAt: subscription.cancelledAt || new Date(),
        notice: 'Renovaciones futuras canceladas. Los despachos de cajitas ya pagados continuarán su entrega.',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al cancelar suscripción';
      return Result.fail(new CancelSubscriptionException(message));
    }
  }
}
