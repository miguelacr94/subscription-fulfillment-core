import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';

export class PauseSubscriptionException extends DomainException {
  public readonly errorCode = 'PAUSE_SUBSCRIPTION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface PauseSubscriptionInput {
  subscriptionId: string;
  customerId: string;
  resumeDate: Date;
}

export interface PauseSubscriptionOutput {
  subscriptionId: string;
  status: string;
  pausedUntil: Date;
}

export class PauseSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepositoryPort) {}

  public async execute(
    input: PauseSubscriptionInput,
  ): Promise<Result<PauseSubscriptionOutput, DomainException>> {
    const subscription = await this.subscriptionRepo.findById(input.subscriptionId);
    if (!subscription) {
      return Result.fail(new PauseSubscriptionException(`Suscripción "${input.subscriptionId}" no encontrada.`));
    }

    if (subscription.customerId !== input.customerId) {
      return Result.fail(
        new PauseSubscriptionException('La suscripción no pertenece al cliente autenticado.'),
      );
    }

    try {
      subscription.pause(input.resumeDate);
      await this.subscriptionRepo.save(subscription);

      return Result.ok({
        subscriptionId: subscription.id,
        status: subscription.status,
        pausedUntil: subscription.pausedUntil!,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al pausar suscripción';
      return Result.fail(new PauseSubscriptionException(message));
    }
  }
}
