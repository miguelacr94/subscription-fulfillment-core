import { Injectable } from '@nestjs/common';
import { PlanRepositoryPort } from '../../domain/ports/outbound/plan-repository.port';
import { Plan } from '../../domain/models/plan.model';
import { BillingCycle } from '@modules/subscriptions/domain/value-objects/subscription-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';

@Injectable()
export class InMemoryPlanRepository implements PlanRepositoryPort {
  private plans: Plan[] = [
    new Plan({
      id: 'plan-monthly-1',
      code: 'PLAN_MONTHLY_COFFEE',
      name: 'Plan Mensual Recurrente',
      description: '1 cajita temática de café cada mes. Cancela cuando quieras.',
      billingCycle: BillingCycle.MONTHLY,
      isPrepaid: false,
      totalBoxesPerCycle: 1,
      price: Money.fromCents(4999, 'USD'),
      isActive: true,
    }),
    new Plan({
      id: 'plan-prep-quarterly-3',
      code: 'PLAN_QUARTERLY_PREPAID',
      name: 'Plan Trimestral Prepago (3 Cajitas)',
      description: '1 cobro único que cubre 3 meses de cajitas con 10% de descuento.',
      billingCycle: BillingCycle.QUARTERLY,
      isPrepaid: true,
      totalBoxesPerCycle: 3,
      price: Money.fromCents(13499, 'USD'),
      isActive: true,
    }),
    new Plan({
      id: 'plan-prep-annual-12',
      code: 'PLAN_ANNUAL_PREPAID',
      name: 'Plan Anual Prepago (12 Cajitas)',
      description: '1 cobro único que cubre el año completo (12 cajitas) con 20% de descuento.',
      billingCycle: BillingCycle.ANNUAL,
      isPrepaid: true,
      totalBoxesPerCycle: 12,
      price: Money.fromCents(47988, 'USD'),
      isActive: true,
    }),
  ];

  async save(plan: Plan): Promise<void> {
    const idx = this.plans.findIndex((p) => p.id === plan.id);
    if (idx >= 0) {
      this.plans[idx] = plan;
    } else {
      this.plans.push(plan);
    }
  }

  async findById(id: string): Promise<Plan | null> {
    return this.plans.find((p) => p.id === id) || null;
  }

  async findByCode(code: string): Promise<Plan | null> {
    return this.plans.find((p) => p.code === code) || null;
  }

  async findActivePlans(): Promise<readonly Plan[]> {
    return this.plans.filter((p) => p.isActive);
  }
}
