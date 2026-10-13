import { Plan } from '../../models/plan.model';

export interface PlanRepositoryPort {
  save(plan: Plan): Promise<void>;
  findById(id: string): Promise<Plan | null>;
  findByCode(code: string): Promise<Plan | null>;
  findActivePlans(): Promise<readonly Plan[]>;
}
