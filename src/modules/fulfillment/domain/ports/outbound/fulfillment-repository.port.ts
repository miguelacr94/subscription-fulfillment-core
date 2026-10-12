import { FulfillmentOrder } from '../../models/fulfillment-order.model';
import { MonthlyPeriodId } from '../../value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from '../../value-objects/fulfillment-status.vo';

export interface FulfillmentRepositoryPort {
  save(order: FulfillmentOrder): Promise<void>;
  findById(id: string): Promise<FulfillmentOrder | null>;
  findBySubscriptionAndPeriod(
    subscriptionId: string,
    periodId: MonthlyPeriodId,
  ): Promise<FulfillmentOrder | null>;
  findBySubscriptionId(subscriptionId: string): Promise<readonly FulfillmentOrder[]>;
  findByPeriodAndStatus(
    periodId: MonthlyPeriodId,
    status: FulfillmentStatus,
  ): Promise<readonly FulfillmentOrder[]>;
}
