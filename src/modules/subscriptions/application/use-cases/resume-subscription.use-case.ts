import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';

export class ResumeSubscriptionException extends DomainException {
  public readonly errorCode = 'RESUME_SUBSCRIPTION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface ResumeSubscriptionInput {
  subscriptionId: string;
  customerId: string;
}

export interface ResumeSubscriptionOutput {
  subscriptionId: string;
  status: string;
}

export class ResumeSubscriptionUseCase {
  constructor(private readonly subscriptionRepo: SubscriptionRepositoryPort) {}

  public async execute(
    input: ResumeSubscriptionInput,
  ): Promise<Result<ResumeSubscriptionOutput, DomainException>> {
    const subscription = await this.subscriptionRepo.findById(input.subscriptionId);
    if (!subscription) {
      return Result.fail(
        new ResumeSubscriptionException(`Suscripción "${input.subscriptionId}" no encontrada.`),
      );
    }

    if (subscription.customerId !== input.customerId) {
      return Result.fail(
        new ResumeSubscriptionException('La suscripción no pertenece al cliente autenticado.'),
      );
    }

    try {
      subscription.resume();
      await this.subscriptionRepo.save(subscription);

      return Result.ok({
        subscriptionId: subscription.id,
        status: subscription.status,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Error al reanudar suscripción';
      return Result.fail(new ResumeSubscriptionException(message));
    }
  }
}
