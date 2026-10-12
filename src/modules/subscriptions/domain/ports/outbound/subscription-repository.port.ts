import { Subscription } from '../../models/subscription.model';
import { SubscriptionStatus } from '../../value-objects/subscription-status.vo';

export interface SubscriptionRepositoryPort {
  save(subscription: Subscription): Promise<void>;
  findById(id: string): Promise<Subscription | null>;
  findByCustomerId(customerId: string): Promise<readonly Subscription[]>;
  findByStatus(status: SubscriptionStatus): Promise<readonly Subscription[]>;
}
