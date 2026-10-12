import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidMonthlyPeriodException extends DomainException {
  public readonly errorCode = 'INVALID_MONTHLY_PERIOD';
  constructor(message: string) {
    super(message);
  }
}

export class MonthlyPeriodId {
  private static readonly PERIOD_REGEX = /^(\d{4})-(0[1-9]|1[0-2])$/;
  public readonly code: string;
  public readonly year: number;
  public readonly month: number;

  private constructor(code: string, year: number, month: number) {
    this.code = code;
    this.year = year;
    this.month = month;
    Object.freeze(this);
  }

  public static create(code: string): MonthlyPeriodId {
    const match = MonthlyPeriodId.PERIOD_REGEX.exec(code);
    if (!match || !match[1] || !match[2]) {
      throw new InvalidMonthlyPeriodException(`Formato de período mensual inválido: "${code}". Debe ser YYYY-MM.`);
    }

    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);

    if (year < 2026 || year > 2100) {
      throw new InvalidMonthlyPeriodException(`El año del período debe estar entre 2026 y 2100. Recibido: ${year}`);
    }

    return new MonthlyPeriodId(code, year, month);
  }

  public getNextPeriod(): MonthlyPeriodId {
    if (this.month === 12) {
      const nextYear = this.year + 1;
      return MonthlyPeriodId.create(`${nextYear}-01`);
    }
    const nextMonth = String(this.month + 1).padStart(2, '0');
    return MonthlyPeriodId.create(`${this.year}-${nextMonth}`);
  }

  public equals(other: MonthlyPeriodId): boolean {
    return this.code === other.code;
  }
}
