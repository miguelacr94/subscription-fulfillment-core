import { Injectable } from '@nestjs/common';
import { FulfillmentRepositoryPort } from '../../domain/ports/outbound/fulfillment-repository.port';
import { FulfillmentOrder } from '../../domain/models/fulfillment-order.model';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';

@Injectable()
export class InMemoryFulfillmentRepository implements FulfillmentRepositoryPort {
  private readonly items: Map<string, FulfillmentOrder> = new Map();

  async save(order: FulfillmentOrder): Promise<void> {
    this.items.set(order.id, order);
  }

  async findById(id: string): Promise<FulfillmentOrder | null> {
    return this.items.get(id) || null;
  }

  async findBySubscriptionAndPeriod(
    subscriptionId: string,
    periodId: MonthlyPeriodId,
  ): Promise<FulfillmentOrder | null> {
    for (const order of this.items.values()) {
      if (
        order.subscriptionId === subscriptionId &&
        order.periodId.equals(periodId)
      ) {
        return order;
      }
    }
    return null;
  }

  async findBySubscriptionId(subscriptionId: string): Promise<readonly FulfillmentOrder[]> {
    return Array.from(this.items.values()).filter(
      (order) => order.subscriptionId === subscriptionId,
    );
  }

  async findByPeriodAndStatus(
    periodId: MonthlyPeriodId,
    status: FulfillmentStatus,
  ): Promise<readonly FulfillmentOrder[]> {
    return Array.from(this.items.values()).filter(
      (order) => order.periodId.equals(periodId) && order.status === status,
    );
  }

  // Helper para pruebas y reseteo
  clear(): void {
    this.items.clear();
  }
}
