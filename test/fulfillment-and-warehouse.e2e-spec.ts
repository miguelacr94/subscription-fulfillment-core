import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { UserRole } from './../src/core/infrastructure/auth/roles.enum';
import { InMemoryFulfillmentRepository } from './../src/modules/fulfillment/infrastructure/adapters/in-memory-fulfillment.repository';
import { InMemorySubscriptionRepository } from './../src/modules/subscriptions/infrastructure/adapters/in-memory-subscription.repository';
import { FulfillmentOrder } from './../src/modules/fulfillment/domain/models/fulfillment-order.model';
import { MonthlyPeriodId } from './../src/modules/fulfillment/domain/value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from './../src/modules/fulfillment/domain/value-objects/fulfillment-status.vo';
import { Subscription } from './../src/modules/subscriptions/domain/models/subscription.model';
import { BillingCycle, SubscriptionStatus } from './../src/modules/subscriptions/domain/value-objects/subscription-status.vo';
import { Money } from './../src/modules/subscriptions/domain/value-objects/money.vo';

describe('Warehouse Fulfillment & Customer Self-Service (e2e)', () => {
  let app: INestApplication;
  let userToken: string;
  let userId: string;
  let adminToken: string;
  let fulfillmentRepo: InMemoryFulfillmentRepository;
  let subRepo: InMemorySubscriptionRepository;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    fulfillmentRepo = moduleFixture.get<InMemoryFulfillmentRepository>(InMemoryFulfillmentRepository);
    subRepo = moduleFixture.get<InMemorySubscriptionRepository>(InMemorySubscriptionRepository);

    // Obtener token para USER
    const userRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'client@procode.dev', role: UserRole.USER });
    userToken = userRes.body.accessToken;
    userId = userRes.body.user.userId;

    // Obtener token para ADMIN
    const adminRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'warehouse-manager@procode.dev', role: UserRole.ADMIN });
    adminToken = adminRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Portal de Autoservicio del Cliente (USER)', () => {
    it('debe permitir al cliente actualizar su dirección de envío antes del corte', async () => {
      const response = await request(app.getHttpServer())
        .put('/api/v1/customers/address')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          street: 'Carrera 11 # 93-50 Apto 701',
          city: 'Bogotá',
          state: 'Cundinamarca',
          postalCode: '110221',
          country: 'Colombia',
          additionalInfo: 'Entregar en recepción con citófono 701',
        })
        .expect(200);

      expect(response.body.shippingAddress).toContain('Carrera 11 # 93-50');
      expect(response.body.notice).toBeDefined();
    });

    it('debe rechazar actualización de dirección con datos inválidos (400)', async () => {
      await request(app.getHttpServer())
        .put('/api/v1/customers/address')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          street: 'A', // Demasiado corto
          city: 'Bogotá',
        })
        .expect(400);
    });

    it('debe permitir pausar, reanudar y cancelar una suscripción', async () => {
      // 1. Crear suscripción activa para el usuario en el repo
      const sub = new Subscription({
        id: 'sub-portal-e2e',
        customerId: userId,
        planId: 'plan-monthly-1',
        status: SubscriptionStatus.ACTIVE,
        currentPeriodId: '2026-10',
        billingCycle: BillingCycle.MONTHLY,
        price: Money.fromCents(4999, 'USD'),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      await subRepo.save(sub);

      // 2. Pausar suscripción
      const pauseDate = new Date();
      pauseDate.setDate(pauseDate.getDate() + 30);

      const pauseRes = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/sub-portal-e2e/pause')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ resumeDate: pauseDate.toISOString() })
        .expect(200);

      expect(pauseRes.body.status).toBe(SubscriptionStatus.PAUSED);

      // 3. Reanudar suscripción
      const resumeRes = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/sub-portal-e2e/resume')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(resumeRes.body.status).toBe(SubscriptionStatus.ACTIVE);

      // 4. Cancelar renovación de suscripción
      const cancelRes = await request(app.getHttpServer())
        .post('/api/v1/subscriptions/sub-portal-e2e/cancel')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ reason: 'Mudanza temporal' })
        .expect(200);

      expect(cancelRes.body.status).toBe(SubscriptionStatus.CANCELLED);
      expect(cancelRes.body.notice).toContain('Los despachos de cajitas ya pagados continuarán su entrega');
    });
  });

  describe('Operaciones de Bodega y Despacho Masivo (ADMIN)', () => {
    const periodCode = '2026-10';

    beforeAll(async () => {
      // Pre-cargar 2 cajitas agendadas para el período
      const order1 = new FulfillmentOrder({
        id: 'box-e2e-1',
        subscriptionId: 'sub-portal-e2e',
        customerId: userId,
        periodId: MonthlyPeriodId.create(periodCode),
        status: FulfillmentStatus.SCHEDULED,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const order2 = new FulfillmentOrder({
        id: 'box-e2e-2',
        subscriptionId: 'sub-portal-e2e-2',
        customerId: userId,
        periodId: MonthlyPeriodId.create(periodCode),
        status: FulfillmentStatus.SCHEDULED,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await fulfillmentRepo.save(order1);
      await fulfillmentRepo.save(order2);
    });

    it('debe rechazar operaciones de bodega si las ejecuta un USER (403 Forbidden)', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/admin/fulfillments/cutoff/${periodCode}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('debe ejecutar el corte mensual (SCHEDULED -> IN_PREPARATION)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/admin/fulfillments/cutoff/${periodCode}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.periodCode).toBe(periodCode);
      expect(res.body.preparedCount).toBeGreaterThanOrEqual(2);

      const box1 = await fulfillmentRepo.findById('box-e2e-1');
      expect(box1?.status).toBe(FulfillmentStatus.IN_PREPARATION);
    });

    it('debe generar el manifiesto de empaque con lista de cajitas', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/admin/fulfillments/manifest/${periodCode}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.periodCode).toBe(periodCode);
      expect(res.body.totalBoxesToPack).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(res.body.items)).toBe(true);
    });

    it('debe ejecutar el despacho masivo con generación de guías y transportadora', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/admin/fulfillments/bulk-dispatch/${periodCode}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.periodCode).toBe(periodCode);
      expect(res.body.totalDispatched).toBeGreaterThanOrEqual(2);
      expect(res.body.carrier).toContain('Coordinadora / Servientrega');
      expect(res.body.waybills.length).toBeGreaterThanOrEqual(2);
      expect(res.body.waybills[0].trackingNumber).toMatch(/^TRACK-/);

      const box1 = await fulfillmentRepo.findById('box-e2e-1');
      expect(box1?.status).toBe(FulfillmentStatus.DISPATCHED);
      expect(box1?.trackingNumber).toBeDefined();
    });

    it('debe reportar un incidente de entrega y marcar la cajita como RETURNED', async () => {
      // Registrar un incidente para box-e2e-1 (que ya fue despachada)
      const res = await request(app.getHttpServer())
        .post('/api/v1/admin/fulfillments/box-e2e-1/incident')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Dirección inexistente reportada por la transportadora',
        })
        .expect(200);

      expect(res.body.orderId).toBe('box-e2e-1');
      expect(res.body.status).toBe(FulfillmentStatus.RETURNED);
      expect(res.body.incidentReason).toContain('Dirección inexistente');

      const box1 = await fulfillmentRepo.findById('box-e2e-1');
      expect(box1?.status).toBe(FulfillmentStatus.RETURNED);
    });
  });
});
