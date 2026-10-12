import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidEmailException extends DomainException {
  public readonly errorCode = 'INVALID_EMAIL';
  constructor(email: string) {
    super(`El correo electrónico "${email}" no tiene un formato válido.`);
  }
}

export class Email {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value.toLowerCase().trim();
    Object.freeze(this);
  }

  public static create(value: string): Email {
    if (!value || !Email.EMAIL_REGEX.test(value)) {
      throw new InvalidEmailException(value);
    }
    return new Email(value);
  }

  public get value(): string {
    return this._value;
  }

  public equals(other: Email): boolean {
    return this._value === other._value;
  }
}
