import { MonthlyPeriodId } from '../value-objects/monthly-period-id.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class PeriodValidationException extends DomainException {
  public readonly errorCode = 'PERIOD_VALIDATION_ERROR';
  constructor(message: string) {
    super(message);
  }
}

export interface MonthlyPeriodProps {
  id: MonthlyPeriodId;
  themeTitle: string;
  cutoffDate: Date;
  shippingStartDate: Date;
  shippingEndDate: Date;
  isLocked: boolean;
}

export class MonthlyPeriod {
  public readonly id: MonthlyPeriodId;
  public readonly themeTitle: string;
  public readonly cutoffDate: Date;
  public readonly shippingStartDate: Date;
  public readonly shippingEndDate: Date;
  private _isLocked: boolean;

  constructor(props: MonthlyPeriodProps) {
    if (props.cutoffDate >= props.shippingStartDate) {
      throw new PeriodValidationException('La fecha de corte debe ser estrictamente anterior al inicio de envíos.');
    }
    if (props.shippingStartDate > props.shippingEndDate) {
      throw new PeriodValidationException('La fecha de inicio de envíos no puede ser posterior a la fecha final.');
    }

    this.id = props.id;
    this.themeTitle = props.themeTitle;
    this.cutoffDate = props.cutoffDate;
    this.shippingStartDate = props.shippingStartDate;
    this.shippingEndDate = props.shippingEndDate;
    this._isLocked = props.isLocked;
  }

  public get isLocked(): boolean {
    return this._isLocked;
  }

  public isPastCutoff(referenceDate: Date = new Date()): boolean {
    return referenceDate > this.cutoffDate;
  }

  public lock(): void {
    this._isLocked = true;
  }
}
