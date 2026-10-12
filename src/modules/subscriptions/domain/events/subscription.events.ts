export interface DomainEvent {
  readonly eventName: string;
  readonly occurredOn: Date;
}

export class SubscriptionActivatedEvent implements DomainEvent {
  public readonly eventName = 'subscription.activated';
  public readonly occurredOn = new Date();

  constructor(
    public readonly subscriptionId: string,
    public readonly customerId: string,
    public readonly planId: string,
  ) {}
}

export class SubscriptionRenewedEvent implements DomainEvent {
  public readonly eventName = 'subscription.renewed';
  public readonly occurredOn = new Date();

  constructor(
    public readonly subscriptionId: string,
    public readonly customerId: string,
    public readonly targetPeriodId: string,
  ) {}
}

export class SubscriptionPausedEvent implements DomainEvent {
  public readonly eventName = 'subscription.paused';
  public readonly occurredOn = new Date();

  constructor(
    public readonly subscriptionId: string,
    public readonly pausedUntil: Date,
  ) {}
}

export class SubscriptionCancelledEvent implements DomainEvent {
  public readonly eventName = 'subscription.cancelled';
  public readonly occurredOn = new Date();

  constructor(
    public readonly subscriptionId: string,
    public readonly reason?: string,
  ) {}
}
