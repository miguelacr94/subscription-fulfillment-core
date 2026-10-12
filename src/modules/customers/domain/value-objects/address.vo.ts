import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidAddressException extends DomainException {
  public readonly errorCode = 'INVALID_ADDRESS';
  constructor(reason: string) {
    super(`Dirección de envío inválida: ${reason}`);
  }
}

export interface AddressProps {
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  additionalInfo?: string;
}

export class Address {
  public readonly street: string;
  public readonly city: string;
  public readonly state: string;
  public readonly postalCode: string;
  public readonly country: string;
  public readonly additionalInfo?: string;

  private constructor(props: AddressProps) {
    this.street = props.street.trim();
    this.city = props.city.trim();
    this.state = props.state.trim();
    this.postalCode = props.postalCode.trim();
    this.country = props.country.trim();
    this.additionalInfo = props.additionalInfo?.trim();
    Object.freeze(this);
  }

  public static create(props: AddressProps): Address {
    if (!props.street || props.street.length < 3) {
      throw new InvalidAddressException('La calle debe tener al menos 3 caracteres.');
    }
    if (!props.city) {
      throw new InvalidAddressException('La ciudad es obligatoria.');
    }
    if (!props.country) {
      throw new InvalidAddressException('El país es obligatorio.');
    }
    return new Address(props);
  }

  public toFullString(): string {
    const complement = this.additionalInfo ? `, ${this.additionalInfo}` : '';
    return `${this.street}${complement}, ${this.city}, ${this.state}, ${this.postalCode}, ${this.country}`;
  }
}
