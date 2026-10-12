import { Subscription } from './subscription.model';
import { SubscriptionStatus, BillingCycle } from '../value-objects/subscription-status.vo';
import { Money } from '../value-objects/money.vo';
import { InvalidSubscriptionOperationException } from './subscription.model';

describe('Subscription Aggregate', () => {
  const createSub = (status = SubscriptionStatus.PENDING_PAYMENT): Subscription => {
    return new Subscription({
      id: 'sub-101',
      customerId: 'cust-202',
      planId: 'plan-coffee-box',
      status,
      billingCycle: BillingCycle.MONTHLY,
      price: Money.fromCents(4999, 'USD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  };

  it('should activate a pending subscription and emit SubscriptionActivatedEvent', () => {
    const sub = createSub(SubscriptionStatus.PENDING_PAYMENT);
    sub.activate();

    expect(sub.status).toBe(SubscriptionStatus.ACTIVE);
    expect(sub.domainEvents).toHaveLength(1);
    expect(sub.domainEvents[0]?.eventName).toBe('subscription.activated');
  });

  it('should renew an active subscription for a target period', () => {
    const sub = createSub(SubscriptionStatus.ACTIVE);
    sub.recordRenewal('2026-11');

    expect(sub.status).toBe(SubscriptionStatus.ACTIVE);
    expect(sub.currentPeriodId).toBe('2026-11');
    expect(sub.domainEvents).toHaveLength(1);
    expect(sub.domainEvents[0]?.eventName).toBe('subscription.renewed');
  });

  it('should pause an active subscription and resume it', () => {
    const sub = createSub(SubscriptionStatus.ACTIVE);
    const resumeDate = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30); // +30 days

    sub.pause(resumeDate);
    expect(sub.status).toBe(SubscriptionStatus.PAUSED);
    expect(sub.pausedUntil).toEqual(resumeDate);

    sub.resume();
    expect(sub.status).toBe(SubscriptionStatus.ACTIVE);
    expect(sub.pausedUntil).toBeUndefined();
  });

  it('should throw when trying to pause an already cancelled subscription', () => {
    const sub = createSub(SubscriptionStatus.CANCELLED);
    const futureDate = new Date(Date.now() + 100000);

    expect(() => sub.pause(futureDate)).toThrow(InvalidSubscriptionOperationException);
  });

  it('should cancel subscription gracefully and preserve cancellation metadata', () => {
    const sub = createSub(SubscriptionStatus.ACTIVE);
    sub.cancel('Usuario solicitó baja por presupuesto');

    expect(sub.status).toBe(SubscriptionStatus.CANCELLED);
    expect(sub.cancellationReason).toBe('Usuario solicitó baja por presupuesto');
    expect(sub.cancelledAt).toBeInstanceOf(Date);
  });
});
