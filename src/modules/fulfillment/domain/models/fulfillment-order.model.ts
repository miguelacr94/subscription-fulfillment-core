import { FulfillmentStatus } from '../value-objects/fulfillment-status.vo';
import { MonthlyPeriodId } from '../value-objects/monthly-period-id.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidFulfillmentOperationException extends DomainException {
  public readonly errorCode = 'INVALID_FULFILLMENT_OPERATION';
  constructor(message: string) {
    super(message);
  }
}

export interface FulfillmentOrderProps {
  id: string;
  subscriptionId: string;
  customerId: string;
  periodId: MonthlyPeriodId;
  status: FulfillmentStatus;
  carrier?: string;
  trackingNumber?: string;
  dispatchedAt?: Date;
  deliveredAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class FulfillmentOrder {
  private readonly _id: string;
  private readonly _subscriptionId: string;
  private readonly _customerId: string;
  private readonly _periodId: MonthlyPeriodId;
  private _status: FulfillmentStatus;
  private _carrier?: string;
  private _trackingNumber?: string;
  private _dispatchedAt?: Date;
  private _deliveredAt?: Date;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: FulfillmentOrderProps) {
    if (!props.id) {
      throw new InvalidFulfillmentOperationException('El ID del despacho es obligatorio.');
    }
    if (!props.subscriptionId) {
      throw new InvalidFulfillmentOperationException('El ID de suscripción es obligatorio.');
    }
    if (!props.customerId) {
      throw new InvalidFulfillmentOperationException('El ID del cliente es obligatorio.');
    }

    this._id = props.id;
    this._subscriptionId = props.subscriptionId;
    this._customerId = props.customerId;
    this._periodId = props.periodId;
    this._status = props.status;
    this._carrier = props.carrier;
    this._trackingNumber = props.trackingNumber;
    this._dispatchedAt = props.dispatchedAt;
    this._deliveredAt = props.deliveredAt;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  public get id(): string {
    return this._id;
  }

  public get subscriptionId(): string {
    return this._subscriptionId;
  }

  public get customerId(): string {
    return this._customerId;
  }

  public get periodId(): MonthlyPeriodId {
    return this._periodId;
  }

  public get status(): FulfillmentStatus {
    return this._status;
  }

  public get carrier(): string | undefined {
    return this._carrier;
  }

  public get trackingNumber(): string | undefined {
    return this._trackingNumber;
  }

  public get dispatchedAt(): Date | undefined {
    return this._dispatchedAt;
  }

  public get deliveredAt(): Date | undefined {
    return this._deliveredAt;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public startPreparation(): void {
    if (this._status !== FulfillmentStatus.SCHEDULED) {
      throw new InvalidFulfillmentOperationException(
        `Solo se puede iniciar preparación desde estado SCHEDULED. Estado actual: ${this._status}.`,
      );
    }
    this._status = FulfillmentStatus.IN_PREPARATION;
    this._updatedAt = new Date();
  }

  public dispatch(carrier: string, trackingNumber: string): void {
    if (this._status !== FulfillmentStatus.IN_PREPARATION) {
      throw new InvalidFulfillmentOperationException(
        `Solo un pedido en empaque puede despacharse. Estado actual: ${this._status}.`,
      );
    }
    if (!carrier || !trackingNumber) {
      throw new InvalidFulfillmentOperationException('La transportadora y el número de guía son obligatorios.');
    }
    this._status = FulfillmentStatus.DISPATCHED;
    this._carrier = carrier;
    this._trackingNumber = trackingNumber;
    this._dispatchedAt = new Date();
    this._updatedAt = new Date();
  }

  public markDelivered(): void {
    if (this._status !== FulfillmentStatus.DISPATCHED) {
      throw new InvalidFulfillmentOperationException(
        `Solo un pedido despachado puede marcarse como entregado. Estado actual: ${this._status}.`,
      );
    }
    this._status = FulfillmentStatus.DELIVERED;
    this._deliveredAt = new Date();
    this._updatedAt = new Date();
  }

  public markReturned(_reason: string): void {
    if (this._status !== FulfillmentStatus.DISPATCHED) {
      throw new InvalidFulfillmentOperationException(
        `Solo un pedido despachado puede registrarse como devuelto/incidente. Estado actual: ${this._status}.`,
      );
    }
    this._status = FulfillmentStatus.RETURNED;
    this._updatedAt = new Date();
  }

  public cancel(): void {
    if (this._status === FulfillmentStatus.DISPATCHED || this._status === FulfillmentStatus.DELIVERED) {
      throw new InvalidFulfillmentOperationException(
        `No se puede cancelar un pedido que ya fue despachado o entregado. Estado actual: ${this._status}.`,
      );
    }
    this._status = FulfillmentStatus.CANCELLED;
    this._updatedAt = new Date();
  }
}

