import { Injectable } from '@nestjs/common';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';
import { Subscription } from '../../domain/models/subscription.model';
import { SubscriptionStatus } from '../../domain/value-objects/subscription-status.vo';

@Injectable()
export class InMemorySubscriptionRepository implements SubscriptionRepositoryPort {
  private readonly items: Map<string, Subscription> = new Map();

  async save(sub: Subscription): Promise<void> {
    this.items.set(sub.id, sub);
  }

  async findById(id: string): Promise<Subscription | null> {
    return this.items.get(id) || null;
  }

  async findByCustomerId(customerId: string): Promise<readonly Subscription[]> {
    return Array.from(this.items.values()).filter((s) => s.customerId === customerId);
  }

  async findByStatus(status: SubscriptionStatus): Promise<readonly Subscription[]> {
    return Array.from(this.items.values()).filter((s) => s.status === status);
  }

  clear(): void {
    this.items.clear();
  }
}
