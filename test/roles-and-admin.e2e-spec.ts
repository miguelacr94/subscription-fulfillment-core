import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';
import { UserRole } from './../src/core/infrastructure/auth/roles.enum';

describe('Roles Guard & Admin Operations (e2e)', () => {
  let app: INestApplication;
  let userToken: string;
  let adminToken: string;
  let superAdminToken: string;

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

    // 1. Obtener token para USER
    const userRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'user@procode.dev', role: UserRole.USER });
    userToken = userRes.body.accessToken;

    // 2. Obtener token para ADMIN
    const adminRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@procode.dev', role: UserRole.ADMIN });
    adminToken = adminRes.body.accessToken;

    // 3. Obtener token para SUPERADMIN
    const superAdminRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'superadmin@procode.dev', role: UserRole.SUPERADMIN });
    superAdminToken = superAdminRes.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Autenticación y Consultas de Usuario (USER role)', () => {
    it('debe rechazar con 401 si no se envía token a /queries/me', () => {
      return request(app.getHttpServer())
        .get('/api/v1/queries/me')
        .expect(401);
    });

    it('debe permitir a USER consultar su perfil en /queries/me', () => {
      return request(app.getHttpServer())
        .get('/api/v1/queries/me')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200)
        .expect((res: request.Response) => {
          expect(res.body.email).toBe('user@procode.dev');
          expect(res.body.role).toBe(UserRole.USER);
        });
    });

    it('debe permitir a USER consultar sus suscripciones y despachos', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/queries/my-subscriptions')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/queries/my-fulfillments')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);
    });
  });

  describe('Control de Acceso a Operaciones de Administración (ADMIN role)', () => {
    it('debe denegar con 403 a USER cuando intenta acceder a /admin/customers', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/customers')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
    });

    it('debe permitir a ADMIN acceder a /admin/customers y /admin/fulfillments', async () => {
      const customersRes = await request(app.getHttpServer())
        .get('/api/v1/admin/customers')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(customersRes.body)).toBe(true);

      const fulfillmentsRes = await request(app.getHttpServer())
        .get('/api/v1/admin/fulfillments')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(Array.isArray(fulfillmentsRes.body)).toBe(true);
    });

    it('debe permitir a ADMIN crear un nuevo período mensual', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/periods')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: '2026-12',
          themeTitle: 'Caja Especial de Navidad 2026',
          cutoffDate: '2026-12-15T23:59:59Z',
          shippingStartDate: '2026-12-18T00:00:00Z',
          shippingEndDate: '2026-12-24T23:59:59Z',
        })
        .expect(201);
    });

    it('debe permitir a ADMIN despachar una orden de fulfillment', () => {
      return request(app.getHttpServer())
        .post('/api/v1/admin/fulfillments/ful-001/dispatch')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          carrier: 'Coordinadora Express',
          trackingNumber: 'TRACK-CO-2026-7788',
        })
        .expect(200)
        .expect((res: request.Response) => {
          expect(res.body.status).toBe('DISPATCHED');
          expect(res.body.carrier).toBe('Coordinadora Express');
        });
    });
  });

  describe('Control de Acceso a Operaciones Exclusivas de SUPERADMIN', () => {
    it('debe denegar con 403 a ADMIN cuando intenta acceder a /admin/metrics', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/metrics')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(403);
    });

    it('debe permitir a SUPERADMIN acceder a /admin/metrics', () => {
      return request(app.getHttpServer())
        .get('/api/v1/admin/metrics')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .expect(200)
        .expect((res: request.Response) => {
          expect(typeof res.body.estimatedMrrUsd).toBe('number');
          expect(typeof res.body.totalCustomers).toBe('number');
        });
    });

    it('debe permitir a SUPERADMIN cambiar el rol de un usuario', () => {
      return request(app.getHttpServer())
        .patch('/api/v1/admin/users/cust-101/role')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({ role: UserRole.ADMIN })
        .expect(200)
        .expect((res: request.Response) => {
          expect(res.body.role).toBe(UserRole.ADMIN);
        });
    });
  });
});
