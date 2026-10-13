import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { UserRole } from './../src/core/infrastructure/auth/roles.enum';
import { PaymentGatewayProvider } from './../src/modules/payments/domain/value-objects/payment-status.vo';

describe('Checkout Asíncrono con Colas RabbitMQ & Planes (e2e)', () => {
  let app: INestApplication;
  let userToken: string;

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

    // Obtener token JWT de usuario
    const userRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'comprador@procode.dev', role: UserRole.USER });
    userToken = userRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/subscriptions/plans debe ser público y listar los 3 planes (mensual, trimestral y anual prepago)', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/subscriptions/plans')
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(3);

    const annualPlan = res.body.find((p: { code: string }) => p.code === 'PLAN_ANNUAL_PREPAID');
    expect(annualPlan).toBeDefined();
    expect(annualPlan.isPrepaid).toBe(true);
    expect(annualPlan.totalBoxesPerCycle).toBe(12);
  });

  it('POST /api/v1/subscriptions/checkout debe recibir la compra, encolar en RabbitMQ y responder 202 Accepted sin timeout', async () => {
    const checkoutPayload = {
      planId: 'plan-prep-annual-12',
      paymentMethod: {
        provider: PaymentGatewayProvider.TRELI,
        gatewayCardToken: 'tok_treli_vault_card_4242',
        cardBrand: 'VISA',
        last4: '4242',
        expMonth: 12,
        expYear: 2029,
      },
    };

    const res = await request(app.getHttpServer())
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send(checkoutPayload)
      .expect(202);

    expect(res.body.status).toBe('PENDING_PAYMENT');
    expect(res.body.isQueuedForAsyncProcessing).toBe(true);
    expect(res.body.priceUsd).toBe(479.88);
    expect(typeof res.body.checkoutSessionId).toBe('string');
  });

  it('POST /api/v1/subscriptions/checkout debe rechazar con 400 si el plan no existe', async () => {
    const invalidPayload = {
      planId: 'plan-inexistente-999',
      paymentMethod: {
        provider: PaymentGatewayProvider.MERCADO_PAGO,
        gatewayCardToken: 'tok_mp_test',
        cardBrand: 'MASTERCARD',
        last4: '1234',
        expMonth: 6,
        expYear: 2028,
      },
    };

    await request(app.getHttpServer())
      .post('/api/v1/subscriptions/checkout')
      .set('Authorization', `Bearer ${userToken}`)
      .send(invalidPayload)
      .expect(400);
  });
});
