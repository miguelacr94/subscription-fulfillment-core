import { PaymentStatus, PaymentGatewayProvider } from '../value-objects/payment-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidPaymentOperationException extends DomainException {
  public readonly errorCode = 'INVALID_PAYMENT_OPERATION';
  constructor(message: string) {
    super(message);
  }
}

export interface PaymentOrderProps {
  id: string;
  subscriptionId: string;
  customerId: string;
  amount: Money;
  provider: PaymentGatewayProvider;
  externalTransactionId?: string;
  status: PaymentStatus;
  errorMessage?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class PaymentOrder {
  private readonly _id: string;
  private readonly _subscriptionId: string;
  private readonly _customerId: string;
  private readonly _amount: Money;
  private readonly _provider: PaymentGatewayProvider;
  private _externalTransactionId?: string;
  private _status: PaymentStatus;
  private _errorMessage?: string;
  private _paidAt?: Date;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: PaymentOrderProps) {
    if (!props.id) {
      throw new InvalidPaymentOperationException('El ID de la orden de pago es obligatorio.');
    }
    if (!props.subscriptionId) {
      throw new InvalidPaymentOperationException('El ID de la suscripción es obligatorio.');
    }

    this._id = props.id;
    this._subscriptionId = props.subscriptionId;
    this._customerId = props.customerId;
    this._amount = props.amount;
    this._provider = props.provider;
    this._externalTransactionId = props.externalTransactionId;
    this._status = props.status;
    this._errorMessage = props.errorMessage;
    this._paidAt = props.paidAt;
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

  public get amount(): Money {
    return this._amount;
  }

  public get provider(): PaymentGatewayProvider {
    return this._provider;
  }

  public get externalTransactionId(): string | undefined {
    return this._externalTransactionId;
  }

  public get status(): PaymentStatus {
    return this._status;
  }

  public get errorMessage(): string | undefined {
    return this._errorMessage;
  }

  public get paidAt(): Date | undefined {
    return this._paidAt;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public markAsPaid(externalTransactionId: string, paidAt: Date = new Date()): void {
    if (this._status === PaymentStatus.PAID) {
      return; // Idempotente
    }
    this._status = PaymentStatus.PAID;
    this._externalTransactionId = externalTransactionId;
    this._paidAt = paidAt;
    this._errorMessage = undefined;
    this._updatedAt = new Date();
  }

  public markAsFailed(reason: string): void {
    if (this._status === PaymentStatus.PAID) {
      throw new InvalidPaymentOperationException('No se puede marcar como fallido un pago que ya fue confirmado.');
    }
    this._status = PaymentStatus.FAILED;
    this._errorMessage = reason;
    this._updatedAt = new Date();
  }
}
