import { Injectable, NotFoundException } from '@nestjs/common';
import { FulfillmentRepositoryPort } from '../../domain/ports/outbound/fulfillment-repository.port';
import { ShippingCarrierPort } from '../../domain/ports/outbound/shipping-carrier.port';
import { CustomerRepositoryPort } from '@modules/customers/domain/ports/outbound/customer-repository.port';
import { SurveyRepositoryPort } from '@modules/surveys/domain/ports/outbound/survey-repository.port';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';

export interface PackingItem {
  readonly orderId: string;
  readonly subscriptionId: string;
  readonly customerName: string;
  readonly shippingAddress: string;
  readonly preferences: Array<{
    code: string;
    text: string;
    selectedOptions?: readonly string[];
    customText?: string;
  }>;
}

export interface PackingManifest {
  readonly periodCode: string;
  readonly generatedAt: string;
  readonly totalBoxesToPack: number;
  readonly items: PackingItem[];
}

export interface BulkDispatchResult {
  readonly periodCode: string;
  readonly totalDispatched: number;
  readonly carrier: string;
  readonly waybills: Array<{
    orderId: string;
    trackingNumber: string;
    labelUrl?: string;
  }>;
}

@Injectable()
export class WarehouseOperationsService {
  constructor(
    private readonly fulfillmentRepo: FulfillmentRepositoryPort,
    private readonly carrierPort: ShippingCarrierPort,
    private readonly customerRepo: CustomerRepositoryPort,
    private readonly surveyRepo: SurveyRepositoryPort,
  ) {}

  public async executeMonthlyCutoff(periodCode: string): Promise<{ periodCode: string; preparedCount: number }> {
    const periodId = MonthlyPeriodId.create(periodCode);
    const scheduledOrders = await this.fulfillmentRepo.findByPeriodAndStatus(
      periodId,
      FulfillmentStatus.SCHEDULED,
    );

    let preparedCount = 0;
    for (const order of scheduledOrders) {
      order.startPreparation();
      await this.fulfillmentRepo.save(order);
      preparedCount++;
    }

    return {
      periodCode,
      preparedCount,
    };
  }

  public async getPackingManifest(periodCode: string): Promise<PackingManifest> {
    const periodId = MonthlyPeriodId.create(periodCode);
    const inPrepOrders = await this.fulfillmentRepo.findByPeriodAndStatus(
      periodId,
      FulfillmentStatus.IN_PREPARATION,
    );

    const items: PackingItem[] = [];

    for (const order of inPrepOrders) {
      const customer = await this.customerRepo.findById(order.customerId);
      const customerName = customer ? customer.fullName : 'Cliente Desconocido';
      const shippingAddress = customer?.shippingAddress?.toFullString() || 'Dirección no registrada';

      // Obtener preferencias de la encuesta
      const responses = await this.surveyRepo.findResponsesByCustomer(order.customerId);
      const latestResponse = responses[responses.length - 1];

      const preferences = latestResponse
        ? latestResponse.answers.map((a) => ({
            code: a.questionCode,
            text: a.questionTextSnapshot,
            selectedOptions: a.selectedOptionIds,
            customText: a.textValue,
          }))
        : [];

      items.push({
        orderId: order.id,
        subscriptionId: order.subscriptionId,
        customerName,
        shippingAddress,
        preferences,
      });
    }

    return {
      periodCode,
      generatedAt: new Date().toISOString(),
      totalBoxesToPack: items.length,
      items,
    };
  }

  public async executeBulkDispatch(periodCode: string): Promise<BulkDispatchResult> {
    const periodId = MonthlyPeriodId.create(periodCode);
    const inPrepOrders = await this.fulfillmentRepo.findByPeriodAndStatus(
      periodId,
      FulfillmentStatus.IN_PREPARATION,
    );

    const ordersForCarrier: Array<{ orderId: string; recipientName: string; shippingAddress: string }> = [];

    for (const order of inPrepOrders) {
      const customer = await this.customerRepo.findById(order.customerId);
      ordersForCarrier.push({
        orderId: order.id,
        recipientName: customer?.fullName || 'Destinatario',
        shippingAddress: customer?.shippingAddress?.toFullString() || 'Dirección de Entrega',
      });
    }

    // Generar guías masivas con la transportadora
    const waybillsMap = await this.carrierPort.generateBulkWaybills(ordersForCarrier);

    const waybillSummaries: Array<{ orderId: string; trackingNumber: string; labelUrl?: string }> = [];

    for (const order of inPrepOrders) {
      const waybill = waybillsMap.get(order.id);
      if (waybill) {
        order.dispatch(waybill.carrier, waybill.trackingNumber);
        await this.fulfillmentRepo.save(order);

        waybillSummaries.push({
          orderId: order.id,
          trackingNumber: waybill.trackingNumber,
          labelUrl: waybill.labelUrl,
        });
      }
    }

    return {
      periodCode,
      totalDispatched: waybillSummaries.length,
      carrier: this.carrierPort.carrierName,
      waybills: waybillSummaries,
    };
  }

  public async reportIncident(
    orderId: string,
    reason: string,
  ): Promise<{ orderId: string; status: string; incidentReason: string }> {
    const order = await this.fulfillmentRepo.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Orden de despacho "${orderId}" no encontrada.`);
    }

    order.markReturned(reason);
    await this.fulfillmentRepo.save(order);

    return {
      orderId,
      status: FulfillmentStatus.RETURNED,
      incidentReason: reason,
    };
  }
}
