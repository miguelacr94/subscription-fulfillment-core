import { PaymentGatewayProvider } from '../value-objects/payment-status.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidPaymentMethodException extends DomainException {
  public readonly errorCode = 'INVALID_PAYMENT_METHOD';
  constructor(message: string) {
    super(message);
  }
}

export interface CustomerPaymentMethodProps {
  id: string;
  customerId: string;
  provider: PaymentGatewayProvider;
  gatewayCardToken: string;
  cardBrand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class CustomerPaymentMethod {
  public readonly id: string;
  public readonly customerId: string;
  public readonly provider: PaymentGatewayProvider;
  public readonly gatewayCardToken: string;
  public readonly cardBrand: string;
  public readonly last4: string;
  public readonly expMonth: number;
  public readonly expYear: number;
  private _isDefault: boolean;
  public readonly createdAt: Date;
  private _updatedAt: Date;

  constructor(props: CustomerPaymentMethodProps) {
    if (!props.id) {
      throw new InvalidPaymentMethodException('El ID del método de pago es obligatorio.');
    }
    if (!props.customerId) {
      throw new InvalidPaymentMethodException('El ID del cliente es obligatorio.');
    }
    if (!props.gatewayCardToken) {
      throw new InvalidPaymentMethodException('El token de la pasarela es obligatorio.');
    }
    if (props.last4.length !== 4) {
      throw new InvalidPaymentMethodException('Los últimos 4 dígitos deben tener exactamente 4 caracteres.');
    }

    this.id = props.id;
    this.customerId = props.customerId;
    this.provider = props.provider;
    this.gatewayCardToken = props.gatewayCardToken;
    this.cardBrand = props.cardBrand.toUpperCase();
    this.last4 = props.last4;
    this.expMonth = props.expMonth;
    this.expYear = props.expYear;
    this._isDefault = props.isDefault;
    this.createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  public get isDefault(): boolean {
    return this._isDefault;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public setDefault(value: boolean): void {
    this._isDefault = value;
    this._updatedAt = new Date();
  }

  public isExpired(referenceDate: Date = new Date()): boolean {
    const currentYear = referenceDate.getFullYear();
    const currentMonth = referenceDate.getMonth() + 1;

    if (this.expYear < currentYear) {
      return true;
    }
    if (this.expYear === currentYear && this.expMonth < currentMonth) {
      return true;
    }
    return false;
  }
}
