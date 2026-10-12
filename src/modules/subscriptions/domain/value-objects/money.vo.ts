import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidMoneyException extends DomainException {
  public readonly errorCode = 'INVALID_MONEY';
  constructor(message: string) {
    super(message);
  }
}

export type Currency = 'USD' | 'COP' | 'MXN';

export class Money {
  public readonly amountInCents: number;
  public readonly currency: Currency;

  private constructor(amountInCents: number, currency: Currency) {
    this.amountInCents = Math.round(amountInCents);
    this.currency = currency;
    Object.freeze(this);
  }

  public static fromCents(amountInCents: number, currency: Currency): Money {
    if (amountInCents < 0) {
      throw new InvalidMoneyException('El monto monetario no puede ser negativo.');
    }
    return new Money(amountInCents, currency);
  }

  public static fromDecimal(amount: number, currency: Currency): Money {
    if (amount < 0) {
      throw new InvalidMoneyException('El monto monetario no puede ser negativo.');
    }
    return new Money(Math.round(amount * 100), currency);
  }

  public get decimalValue(): number {
    return this.amountInCents / 100;
  }

  public add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new InvalidMoneyException(`No se pueden sumar montos de distintas monedas: ${this.currency} y ${other.currency}`);
    }
    return new Money(this.amountInCents + other.amountInCents, this.currency);
  }

  public equals(other: Money): boolean {
    return this.amountInCents === other.amountInCents && this.currency === other.currency;
  }
}
