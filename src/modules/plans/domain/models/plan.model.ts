import { BillingCycle } from '@modules/subscriptions/domain/value-objects/subscription-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidPlanException extends DomainException {
  public readonly errorCode = 'INVALID_PLAN_CONFIG';
  constructor(message: string) {
    super(message);
  }
}

export interface PlanProps {
  id: string;
  code: string;
  name: string;
  description: string;
  billingCycle: BillingCycle;
  isPrepaid: boolean;
  totalBoxesPerCycle: number;
  price: Money;
  isActive: boolean;
}

export class Plan {
  public readonly id: string;
  public readonly code: string;
  public readonly name: string;
  public readonly description: string;
  public readonly billingCycle: BillingCycle;
  public readonly isPrepaid: boolean;
  public readonly totalBoxesPerCycle: number;
  public readonly price: Money;
  private _isActive: boolean;

  constructor(props: PlanProps) {
    if (!props.id) {
      throw new InvalidPlanException('El ID del plan es obligatorio.');
    }
    if (!props.name || props.name.trim().length === 0) {
      throw new InvalidPlanException('El nombre del plan es obligatorio.');
    }
    if (props.totalBoxesPerCycle < 1) {
      throw new InvalidPlanException('El plan debe incluir al menos 1 cajita por ciclo.');
    }

    this.id = props.id;
    this.code = props.code;
    this.name = props.name;
    this.description = props.description;
    this.billingCycle = props.billingCycle;
    this.isPrepaid = props.isPrepaid;
    this.totalBoxesPerCycle = props.totalBoxesPerCycle;
    this.price = props.price;
    this._isActive = props.isActive;
  }

  public get isActive(): boolean {
    return this._isActive;
  }

  public deactivate(): void {
    this._isActive = false;
  }

  public activate(): void {
    this._isActive = true;
  }
}
