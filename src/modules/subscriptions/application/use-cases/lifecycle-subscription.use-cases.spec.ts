import { PauseSubscriptionUseCase } from './pause-subscription.use-case';
import { ResumeSubscriptionUseCase } from './resume-subscription.use-case';
import { CancelSubscriptionUseCase } from './cancel-subscription.use-case';
import { InMemorySubscriptionRepository } from '../../infrastructure/adapters/in-memory-subscription.repository';
import { Subscription } from '../../domain/models/subscription.model';
import { BillingCycle, SubscriptionStatus } from '../../domain/value-objects/subscription-status.vo';
import { Money } from '../../domain/value-objects/money.vo';

describe('Subscription Lifecycle Use Cases (Self-Service: Pause, Resume, Cancel)', () => {
  let subRepo: InMemorySubscriptionRepository;
  let pauseUseCase: PauseSubscriptionUseCase;
  let resumeUseCase: ResumeSubscriptionUseCase;
  let cancelUseCase: CancelSubscriptionUseCase;

  const customerId = 'cust-self-service-1';
  let activeSubscription: Subscription;

  beforeEach(() => {
    subRepo = new InMemorySubscriptionRepository();
    pauseUseCase = new PauseSubscriptionUseCase(subRepo);
    resumeUseCase = new ResumeSubscriptionUseCase(subRepo);
    cancelUseCase = new CancelSubscriptionUseCase(subRepo);

    activeSubscription = new Subscription({
      id: 'sub-active-1',
      customerId,
      planId: 'plan-monthly-1',
      status: SubscriptionStatus.ACTIVE,
      currentPeriodId: '2026-10',
      billingCycle: BillingCycle.MONTHLY,
      price: Money.fromCents(4999, 'USD'),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  });

  describe('PauseSubscriptionUseCase', () => {
    it('debe pausar una suscripción activa con una fecha futura válida', async () => {
      await subRepo.save(activeSubscription);

      const resumeDate = new Date();
      resumeDate.setDate(resumeDate.getDate() + 30); // 30 días al futuro

      const result = await pauseUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId,
        resumeDate,
      });

      expect(result.isSuccess).toBe(true);
      expect(result.getValue().status).toBe(SubscriptionStatus.PAUSED);
      expect(result.getValue().pausedUntil).toEqual(resumeDate);

      const saved = await subRepo.findById('sub-active-1');
      expect(saved?.status).toBe(SubscriptionStatus.PAUSED);
    });

    it('debe fallar si el cliente intenta pausar una suscripción que no le pertenece', async () => {
      await subRepo.save(activeSubscription);

      const resumeDate = new Date();
      resumeDate.setDate(resumeDate.getDate() + 15);

      const result = await pauseUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId: 'otro-cliente-malicioso',
        resumeDate,
      });

      expect(result.isSuccess).toBe(false);
      expect(result.error?.message).toContain('no pertenece al cliente autenticado');
    });

    it('debe fallar si la fecha de reanudación es en el pasado', async () => {
      await subRepo.save(activeSubscription);

      const pastDate = new Date('2020-01-01');

      const result = await pauseUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId,
        resumeDate: pastDate,
      });

      expect(result.isSuccess).toBe(false);
      expect(result.error?.message).toContain('fecha de reanudación debe ser futura');
    });
  });

  describe('ResumeSubscriptionUseCase', () => {
    it('debe reanudar una suscripción pausada y devolverla a ACTIVE', async () => {
      const resumeDate = new Date();
      resumeDate.setDate(resumeDate.getDate() + 20);
      activeSubscription.pause(resumeDate);
      await subRepo.save(activeSubscription);

      const result = await resumeUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId,
      });

      expect(result.isSuccess).toBe(true);
      expect(result.getValue().status).toBe(SubscriptionStatus.ACTIVE);

      const saved = await subRepo.findById('sub-active-1');
      expect(saved?.status).toBe(SubscriptionStatus.ACTIVE);
      expect(saved?.pausedUntil).toBeUndefined();
    });

    it('debe fallar si la suscripción no estaba en pausa', async () => {
      await subRepo.save(activeSubscription); // Está ACTIVE

      const result = await resumeUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId,
      });

      expect(result.isSuccess).toBe(false);
      expect(result.error?.message).toContain('Solo una suscripción pausada puede ser reanudada');
    });
  });

  describe('CancelSubscriptionUseCase', () => {
    it('debe cancelar la renovación recurrente de una suscripción activa', async () => {
      await subRepo.save(activeSubscription);

      const result = await cancelUseCase.execute({
        subscriptionId: 'sub-active-1',
        customerId,
        reason: 'Demasiado café acumulado en casa',
      });

      expect(result.isSuccess).toBe(true);
      expect(result.getValue().status).toBe(SubscriptionStatus.CANCELLED);
      expect(result.getValue().notice).toContain('Los despachos de cajitas ya pagados continuarán su entrega');

      const saved = await subRepo.findById('sub-active-1');
      expect(saved?.status).toBe(SubscriptionStatus.CANCELLED);
      expect(saved?.cancellationReason).toBe('Demasiado café acumulado en casa');
    });
  });
});
