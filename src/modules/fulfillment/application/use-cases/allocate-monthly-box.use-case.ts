import { FulfillmentOrder } from '../../domain/models/fulfillment-order.model';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';
import { FulfillmentRepositoryPort } from '../../domain/ports/outbound/fulfillment-repository.port';
import { MonthlyPeriod } from '../../domain/models/monthly-period.model';
import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { v4 as uuidv4 } from 'uuid';

export class DuplicateFulfillmentException extends DomainException {
  public readonly errorCode = 'DUPLICATE_FULFILLMENT_PERIOD';
  constructor(subscriptionId: string, periodCode: string) {
    super(`La suscripción "${subscriptionId}" ya tiene un despacho asignado para el período "${periodCode}".`);
  }
}

export class PeriodLockedException extends DomainException {
  public readonly errorCode = 'PERIOD_LOCKED';
  constructor(periodCode: string) {
    super(`El período mensual "${periodCode}" se encuentra bloqueado para nuevas asignaciones.`);
  }
}

export interface AllocateMonthlyBoxInput {
  subscriptionId: string;
  customerId: string;
  requestedPeriod: MonthlyPeriod;
  referenceDate?: Date;
}

export class AllocateMonthlyBoxUseCase {
  constructor(private readonly fulfillmentRepo: FulfillmentRepositoryPort) {}

  public async execute(input: AllocateMonthlyBoxInput): Promise<Result<FulfillmentOrder, DomainException>> {
    const { subscriptionId, customerId, requestedPeriod } = input;
    const now = input.referenceDate ?? new Date();

    if (requestedPeriod.isLocked) {
      return Result.fail(new PeriodLockedException(requestedPeriod.id.code));
    }

    // Si ya pasó la fecha de corte del mes, el despacho se asigna al siguiente período
    let targetPeriodId = requestedPeriod.id;
    if (requestedPeriod.isPastCutoff(now)) {
      targetPeriodId = requestedPeriod.id.getNextPeriod();
    }

    // Regla Crítica de Integridad: Verificar unicidad por (subscription_id, period_id)
    const existingOrder = await this.fulfillmentRepo.findBySubscriptionAndPeriod(subscriptionId, targetPeriodId);
    if (existingOrder) {
      return Result.fail(new DuplicateFulfillmentException(subscriptionId, targetPeriodId.code));
    }

    const newOrder = new FulfillmentOrder({
      id: uuidv4(),
      subscriptionId,
      customerId,
      periodId: targetPeriodId,
      status: FulfillmentStatus.SCHEDULED,
      createdAt: now,
      updatedAt: now,
    });

    await this.fulfillmentRepo.save(newOrder);
    return Result.ok(newOrder);
  }
}
