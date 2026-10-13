import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { FulfillmentRepositoryPort } from '../../domain/ports/outbound/fulfillment-repository.port';
import { SubscriptionRepositoryPort } from '@modules/subscriptions/domain/ports/outbound/subscription-repository.port';
import { PlanRepositoryPort } from '@modules/plans/domain/ports/outbound/plan-repository.port';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { MonthlyPeriod } from '../../domain/models/monthly-period.model';
import { FulfillmentOrder } from '../../domain/models/fulfillment-order.model';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';
import { v4 as uuidv4 } from 'uuid';

export interface PaymentSucceededMessage {
  paymentOrderId: string;
  subscriptionId: string;
  customerId: string;
  externalTransactionId: string;
  amountCents: number;
  currency: string;
}

@Injectable()
export class FulfillmentAllocationConsumer implements OnModuleInit {
  private readonly logger = new Logger(FulfillmentAllocationConsumer.name);

  // Período activo de referencia por defecto (ej. Octubre 2026)
  private currentPeriod = new MonthlyPeriod({
    id: MonthlyPeriodId.create('2026-10'),
    themeTitle: 'Caja Selección Cafés de Origen',
    cutoffDate: new Date('2026-10-20T23:59:59Z'),
    shippingStartDate: new Date('2026-10-25T00:00:00Z'),
    shippingEndDate: new Date('2026-10-30T23:59:59Z'),
    isLocked: false,
  });

  constructor(
    private readonly messageBroker: MessageBrokerPort,
    private readonly fulfillmentRepo: FulfillmentRepositoryPort,
    private readonly subscriptionRepo: SubscriptionRepositoryPort,
    private readonly planRepo: PlanRepositoryPort,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.messageBroker.subscribe<PaymentSucceededMessage>(
      QUEUES.PAYMENT_SUCCEEDED,
      this.handlePaymentSucceeded.bind(this),
    );
  }

  public setCurrentPeriod(period: MonthlyPeriod): void {
    this.currentPeriod = period;
  }

  public async handlePaymentSucceeded(message: PaymentSucceededMessage): Promise<void> {
    this.logger.log(`[Fulfillment Consumer] Pago confirmado para suscripción "${message.subscriptionId}". Iniciando asignación de cajitas.`);

    const subscription = await this.subscriptionRepo.findById(message.subscriptionId);
    if (!subscription) {
      this.logger.error(`Suscripción "${message.subscriptionId}" no encontrada al intentar asignar cajitas.`);
      return;
    }

    const plan = await this.planRepo.findById(subscription.planId);
    const totalBoxesToSchedule = plan ? plan.totalBoxesPerCycle : 1;

    // Calcular período inicial respetando fecha de corte
    const now = new Date();
    let targetPeriodId = this.currentPeriod.id;
    if (this.currentPeriod.isPastCutoff(now)) {
      targetPeriodId = this.currentPeriod.id.getNextPeriod();
    }

    const scheduledOrderIds: string[] = [];

    // Asignar N cajitas (1 si es mensual, 3 o 12 si es prepago trimestral o anual)
    for (let i = 0; i < totalBoxesToSchedule; i++) {
      const existing = await this.fulfillmentRepo.findBySubscriptionAndPeriod(
        subscription.id,
        targetPeriodId,
      );

      if (!existing) {
        const order = new FulfillmentOrder({
          id: uuidv4(),
          subscriptionId: subscription.id,
          customerId: subscription.customerId,
          periodId: targetPeriodId,
          status: FulfillmentStatus.SCHEDULED,
          createdAt: now,
          updatedAt: now,
        });

        await this.fulfillmentRepo.save(order);
        scheduledOrderIds.push(order.id);
        this.logger.log(
          `[Fulfillment Consumer] Cajita agendada: Orden "${order.id}" para período "${targetPeriodId.code}"`,
        );
      }

      // Siguiente período consecutivo para la próxima cajita del ciclo
      targetPeriodId = targetPeriodId.getNextPeriod();
    }

    this.logger.log(
      `[Fulfillment Consumer] Total de cajitas agendadas para suscripción "${subscription.id}": ${scheduledOrderIds.length}`,
    );

    // Publicar evento en la cola para notificaciones o actualización de bodega
    await this.messageBroker.publish(QUEUES.FULFILLMENT_ALLOCATE_REQUESTED, {
      subscriptionId: subscription.id,
      customerId: subscription.customerId,
      allocatedOrderIds: scheduledOrderIds,
      totalBoxes: scheduledOrderIds.length,
    });
  }
}
