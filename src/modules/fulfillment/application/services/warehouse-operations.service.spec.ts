import { WarehouseOperationsService } from './warehouse-operations.service';
import { InMemoryFulfillmentRepository } from '../../infrastructure/adapters/in-memory-fulfillment.repository';
import { MockShippingCarrierAdapter } from '../../infrastructure/adapters/mock-shipping-carrier.adapter';
import { InMemoryCustomerRepository } from '@modules/customers/infrastructure/adapters/in-memory-customer.repository';
import { InMemorySurveyRepository } from '@modules/surveys/infrastructure/adapters/in-memory-survey.repository';
import { FulfillmentOrder } from '../../domain/models/fulfillment-order.model';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';
import { Customer } from '@modules/customers/domain/models/customer.model';
import { Email } from '@modules/customers/domain/value-objects/email.vo';
import { Address } from '@modules/customers/domain/value-objects/address.vo';
import { SurveyResponse } from '@modules/surveys/domain/models/survey-response.model';

describe('WarehouseOperationsService', () => {
  let service: WarehouseOperationsService;
  let fulfillmentRepo: InMemoryFulfillmentRepository;
  let carrierAdapter: MockShippingCarrierAdapter;
  let customerRepo: InMemoryCustomerRepository;
  let surveyRepo: InMemorySurveyRepository;

  const periodCode = '2026-10';
  const periodId = MonthlyPeriodId.create(periodCode);

  beforeEach(() => {
    fulfillmentRepo = new InMemoryFulfillmentRepository();
    carrierAdapter = new MockShippingCarrierAdapter();
    customerRepo = new InMemoryCustomerRepository();
    surveyRepo = new InMemorySurveyRepository();

    service = new WarehouseOperationsService(
      fulfillmentRepo,
      carrierAdapter,
      customerRepo,
      surveyRepo,
    );
  });

  it('debe ejecutar el corte mensual cambiando órdenes de SCHEDULED a IN_PREPARATION', async () => {
    const order1 = new FulfillmentOrder({
      id: 'order-1',
      subscriptionId: 'sub-1',
      customerId: 'cust-1',
      periodId,
      status: FulfillmentStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const order2 = new FulfillmentOrder({
      id: 'order-2',
      subscriptionId: 'sub-2',
      customerId: 'cust-2',
      periodId,
      status: FulfillmentStatus.SCHEDULED,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await fulfillmentRepo.save(order1);
    await fulfillmentRepo.save(order2);

    const result = await service.executeMonthlyCutoff(periodCode);

    expect(result.preparedCount).toBe(2);
    expect(result.periodCode).toBe(periodCode);

    const updated1 = await fulfillmentRepo.findById('order-1');
    const updated2 = await fulfillmentRepo.findById('order-2');
    expect(updated1?.status).toBe(FulfillmentStatus.IN_PREPARATION);
    expect(updated2?.status).toBe(FulfillmentStatus.IN_PREPARATION);
  });

  it('debe generar el manifiesto de empaque con datos del cliente y snapshot de encuesta', async () => {
    const customer = new Customer({
      id: 'cust-1',
      email: Email.create('juan@procode.dev'),
      firstName: 'Juan',
      lastName: 'Valdez',
      shippingAddress: Address.create({
        street: 'Carrera 7 # 72-10',
        city: 'Bogotá',
        state: 'Cundinamarca',
        postalCode: '110221',
        country: 'Colombia',
      }),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await customerRepo.save(customer);

    const surveyResponse = new SurveyResponse({
      id: 'resp-1',
      customerId: 'cust-1',
      surveyVersionId: 'v1.0.0',
      versionNumberSnapshot: 1,
      answers: [
        {
          questionId: 'q-1',
          questionCode: 'COFFEE_ROAST_LEVEL',
          questionTextSnapshot: '¿Qué nivel de tueste prefieres?',
          selectedOptionIds: ['opt-medium-roast'],
        },
      ],
      submittedAt: new Date(),
    });
    await surveyRepo.saveResponse(surveyResponse);

    const order = new FulfillmentOrder({
      id: 'order-pack-1',
      subscriptionId: 'sub-pack-1',
      customerId: 'cust-1',
      periodId,
      status: FulfillmentStatus.IN_PREPARATION,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await fulfillmentRepo.save(order);

    const manifest = await service.getPackingManifest(periodCode);

    expect(manifest.totalBoxesToPack).toBe(1);
    expect(manifest.items[0]?.customerName).toBe('Juan Valdez');
    expect(manifest.items[0]?.shippingAddress).toContain('Carrera 7 # 72-10');
    expect(manifest.items[0]?.preferences).toHaveLength(1);
    expect(manifest.items[0]?.preferences[0]?.code).toBe('COFFEE_ROAST_LEVEL');
  });

  it('debe ejecutar el despacho masivo con la transportadora y actualizar a DISPATCHED con guías', async () => {
    const order = new FulfillmentOrder({
      id: 'order-dispatch-1',
      subscriptionId: 'sub-dispatch-1',
      customerId: 'cust-1',
      periodId,
      status: FulfillmentStatus.IN_PREPARATION,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await fulfillmentRepo.save(order);

    const result = await service.executeBulkDispatch(periodCode);

    expect(result.totalDispatched).toBe(1);
    expect(result.carrier).toBe(carrierAdapter.carrierName);
    expect(result.waybills[0]?.trackingNumber).toMatch(/^TRACK-/);

    const updated = await fulfillmentRepo.findById('order-dispatch-1');
    expect(updated?.status).toBe(FulfillmentStatus.DISPATCHED);
    expect(updated?.carrier).toBe(carrierAdapter.carrierName);
    expect(updated?.trackingNumber).toBeDefined();
    expect(updated?.dispatchedAt).toBeDefined();
  });

  it('debe registrar un incidente de entrega y marcar la orden como RETURNED', async () => {
    const order = new FulfillmentOrder({
      id: 'order-incident-1',
      subscriptionId: 'sub-1',
      customerId: 'cust-1',
      periodId,
      status: FulfillmentStatus.DISPATCHED,
      carrier: 'Coordinadora',
      trackingNumber: 'TRACK-123456',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await fulfillmentRepo.save(order);

    const incident = await service.reportIncident(
      'order-incident-1',
      'Dirección errónea - Devolución a bodega',
    );

    expect(incident.status).toBe(FulfillmentStatus.RETURNED);
    expect(incident.incidentReason).toBe('Dirección errónea - Devolución a bodega');

    const updated = await fulfillmentRepo.findById('order-incident-1');
    expect(updated?.status).toBe(FulfillmentStatus.RETURNED);
  });
});
