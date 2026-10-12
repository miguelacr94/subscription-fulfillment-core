import { SubscriptionStatus, BillingCycle } from '../value-objects/subscription-status.vo';
import { Money } from '../value-objects/money.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import {
  DomainEvent,
  SubscriptionActivatedEvent,
  SubscriptionRenewedEvent,
  SubscriptionPausedEvent,
  SubscriptionCancelledEvent,
} from '../events/subscription.events';

export class InvalidSubscriptionOperationException extends DomainException {
  public readonly errorCode = 'INVALID_SUBSCRIPTION_OPERATION';
  constructor(message: string) {
    super(message);
  }
}

export interface SubscriptionProps {
  id: string;
  customerId: string;
  planId: string;
  status: SubscriptionStatus;
  billingCycle: BillingCycle;
  price: Money;
  currentPeriodId?: string;
  pausedUntil?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class Subscription {
  private readonly _id: string;
  private readonly _customerId: string;
  private readonly _planId: string;
  private _status: SubscriptionStatus;
  private _billingCycle: BillingCycle;
  private _price: Money;
  private _currentPeriodId?: string;
  private _pausedUntil?: Date;
  private _cancelledAt?: Date;
  private _cancellationReason?: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private readonly _domainEvents: DomainEvent[] = [];

  constructor(props: SubscriptionProps) {
    if (!props.id) {
      throw new InvalidSubscriptionOperationException('El ID de la suscripción es obligatorio.');
    }
    if (!props.customerId) {
      throw new InvalidSubscriptionOperationException('El ID del cliente es obligatorio.');
    }
    if (!props.planId) {
      throw new InvalidSubscriptionOperationException('El ID del plan es obligatorio.');
    }

    this._id = props.id;
    this._customerId = props.customerId;
    this._planId = props.planId;
    this._status = props.status;
    this._billingCycle = props.billingCycle;
    this._price = props.price;
    this._currentPeriodId = props.currentPeriodId;
    this._pausedUntil = props.pausedUntil;
    this._cancelledAt = props.cancelledAt;
    this._cancellationReason = props.cancellationReason;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  public get id(): string {
    return this._id;
  }

  public get customerId(): string {
    return this._customerId;
  }

  public get planId(): string {
    return this._planId;
  }

  public get status(): SubscriptionStatus {
    return this._status;
  }

  public get billingCycle(): BillingCycle {
    return this._billingCycle;
  }

  public get price(): Money {
    return this._price;
  }

  public get currentPeriodId(): string | undefined {
    return this._currentPeriodId;
  }

  public get pausedUntil(): Date | undefined {
    return this._pausedUntil;
  }

  public get cancelledAt(): Date | undefined {
    return this._cancelledAt;
  }

  public get cancellationReason(): string | undefined {
    return this._cancellationReason;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public get domainEvents(): readonly DomainEvent[] {
    return Object.freeze([...this._domainEvents]);
  }

  public clearDomainEvents(): void {
    this._domainEvents.length = 0;
  }

  public activate(): void {
    if (this._status === SubscriptionStatus.CANCELLED || this._status === SubscriptionStatus.EXPIRED) {
      throw new InvalidSubscriptionOperationException(
        `No se puede activar una suscripción en estado ${this._status}.`,
      );
    }
    this._status = SubscriptionStatus.ACTIVE;
    this._updatedAt = new Date();
    this._domainEvents.push(new SubscriptionActivatedEvent(this._id, this._customerId, this._planId));
  }

  public recordRenewal(targetPeriodId: string): void {
    if (this._status === SubscriptionStatus.CANCELLED || this._status === SubscriptionStatus.EXPIRED) {
      throw new InvalidSubscriptionOperationException(
        `No se puede renovar una suscripción en estado ${this._status}.`,
      );
    }
    this._status = SubscriptionStatus.ACTIVE;
    this._currentPeriodId = targetPeriodId;
    this._updatedAt = new Date();
    this._domainEvents.push(new SubscriptionRenewedEvent(this._id, this._customerId, targetPeriodId));
  }

  public pause(untilDate: Date): void {
    if (this._status !== SubscriptionStatus.ACTIVE) {
      throw new InvalidSubscriptionOperationException(
        `Solo una suscripción activa puede ser pausada. Estado actual: ${this._status}.`,
      );
    }
    if (untilDate <= new Date()) {
      throw new InvalidSubscriptionOperationException('La fecha de reanudación debe ser futura.');
    }
    this._status = SubscriptionStatus.PAUSED;
    this._pausedUntil = untilDate;
    this._updatedAt = new Date();
    this._domainEvents.push(new SubscriptionPausedEvent(this._id, untilDate));
  }

  public resume(): void {
    if (this._status !== SubscriptionStatus.PAUSED) {
      throw new InvalidSubscriptionOperationException(
        `Solo una suscripción pausada puede ser reanudada. Estado actual: ${this._status}.`,
      );
    }
    this._status = SubscriptionStatus.ACTIVE;
    this._pausedUntil = undefined;
    this._updatedAt = new Date();
    this._domainEvents.push(new SubscriptionActivatedEvent(this._id, this._customerId, this._planId));
  }

  public markPastDue(): void {
    if (this._status === SubscriptionStatus.ACTIVE) {
      this._status = SubscriptionStatus.PAST_DUE;
      this._updatedAt = new Date();
    }
  }

  public cancel(reason?: string): void {
    if (this._status === SubscriptionStatus.CANCELLED) {
      return;
    }
    this._status = SubscriptionStatus.CANCELLED;
    this._cancelledAt = new Date();
    this._cancellationReason = reason;
    this._updatedAt = new Date();
    this._domainEvents.push(new SubscriptionCancelledEvent(this._id, reason));
  }
}
