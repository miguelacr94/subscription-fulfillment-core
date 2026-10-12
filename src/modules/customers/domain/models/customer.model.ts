import { Email } from '../value-objects/email.vo';
import { Address } from '../value-objects/address.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class CustomerValidationException extends DomainException {
  public readonly errorCode = 'CUSTOMER_VALIDATION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface CustomerProps {
  id: string;
  email: Email;
  firstName: string;
  lastName: string;
  shippingAddress?: Address;
  passwordHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

export class Customer {
  private readonly _id: string;
  private _email: Email;
  private _firstName: string;
  private _lastName: string;
  private _shippingAddress?: Address;
  private _passwordHash?: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  constructor(props: CustomerProps) {
    if (!props.id) {
      throw new CustomerValidationException('El ID del cliente es obligatorio.');
    }
    if (!props.firstName || props.firstName.trim().length === 0) {
      throw new CustomerValidationException('El nombre del cliente es obligatorio.');
    }
    if (!props.lastName || props.lastName.trim().length === 0) {
      throw new CustomerValidationException('El apellido del cliente es obligatorio.');
    }

    this._id = props.id;
    this._email = props.email;
    this._firstName = props.firstName.trim();
    this._lastName = props.lastName.trim();
    this._shippingAddress = props.shippingAddress;
    this._passwordHash = props.passwordHash;
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  public get id(): string {
    return this._id;
  }

  public get email(): Email {
    return this._email;
  }

  public get fullName(): string {
    return `${this._firstName} ${this._lastName}`;
  }

  public get shippingAddress(): Address | undefined {
    return this._shippingAddress;
  }

  public get passwordHash(): string | undefined {
    return this._passwordHash;
  }

  public get createdAt(): Date {
    return this._createdAt;
  }

  public get updatedAt(): Date {
    return this._updatedAt;
  }

  public updateShippingAddress(address: Address): void {
    this._shippingAddress = address;
    this._updatedAt = new Date();
  }

  public updatePasswordHash(hash: string): void {
    if (!hash || hash.length < 8) {
      throw new CustomerValidationException('El hash de contraseña es inválido.');
    }
    this._passwordHash = hash;
    this._updatedAt = new Date();
  }
}
