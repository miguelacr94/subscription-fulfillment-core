export interface IntegrationEvent<T = unknown> {
  readonly eventId: string;
  readonly eventName: string;
  readonly timestamp: Date;
  readonly payload: T;
}

export interface MessageBrokerPort {
  publish<T>(topicOrQueue: string, message: T): Promise<void>;
  subscribe<T>(topicOrQueue: string, handler: (message: T) => Promise<void>): Promise<void>;
}

export const QUEUES = {
  CHECKOUT_REQUESTED: 'orders.checkout.requested',
  PAYMENT_CHARGE_REQUESTED: 'payments.charge.requested',
  PAYMENT_SUCCEEDED: 'payments.succeeded',
  PAYMENT_FAILED: 'payments.failed',
  FULFILLMENT_ALLOCATE_REQUESTED: 'fulfillments.allocate.requested',
  NOTIFICATIONS_SEND: 'notifications.send',
} as const;
