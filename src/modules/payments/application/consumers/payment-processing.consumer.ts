import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { PaymentOrderRepositoryPort } from '../../domain/ports/outbound/payment-order-repository.port';
import { SubscriptionRepositoryPort } from '@modules/subscriptions/domain/ports/outbound/subscription-repository.port';
import { PaymentOrder } from '../../domain/models/payment-order.model';
import { PaymentStatus, PaymentGatewayProvider } from '../../domain/value-objects/payment-status.vo';
import { Money, Currency } from '@modules/subscriptions/domain/value-objects/money.vo';
import { v4 as uuidv4 } from 'uuid';

export interface PaymentChargeMessage {
  checkoutSessionId?: string;
  jobId?: string;
  subscriptionId: string;
  customerId: string;
  amountCents: number;
  currency: Currency;
  paymentMethodId: string;
  gatewayCardToken: string;
  provider: PaymentGatewayProvider;
  isRecurringRenewal?: boolean;
}

@Injectable()
export class PaymentProcessingConsumer implements OnModuleInit {
  private readonly logger = new Logger(PaymentProcessingConsumer.name);

  constructor(
    private readonly messageBroker: MessageBrokerPort,
    private readonly paymentOrderRepo: PaymentOrderRepositoryPort,
    private readonly subscriptionRepo: SubscriptionRepositoryPort,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.messageBroker.subscribe<PaymentChargeMessage>(
      QUEUES.PAYMENT_CHARGE_REQUESTED,
      this.handlePaymentCharge.bind(this),
    );
  }

  public async handlePaymentCharge(message: PaymentChargeMessage): Promise<void> {
    this.logger.log(`[Consumer] Procesando cobro para suscripción "${message.subscriptionId}" por ${message.amountCents} centavos`);

    const orderId = uuidv4();
    const externalTxId = `tx-${message.provider.toLowerCase()}-${Date.now()}`;

    // 1. Registrar la orden de pago
    const paymentOrder = new PaymentOrder({
      id: orderId,
      subscriptionId: message.subscriptionId,
      customerId: message.customerId,
      amount: Money.fromCents(message.amountCents, message.currency),
      provider: message.provider,
      externalTransactionId: externalTxId,
      status: PaymentStatus.PENDING,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await this.paymentOrderRepo.save(paymentOrder);

    // 2. Simular/procesar con la pasarela (en producción, llamada HTTP con timeout controlado)
    // Asumimos aprobación para tarjetas válidas de prueba
    const isApproved = !message.gatewayCardToken.includes('fail');

    if (isApproved) {
      paymentOrder.markAsPaid(externalTxId, new Date());
      await this.paymentOrderRepo.save(paymentOrder);

      // Activar suscripción
      const subscription = await this.subscriptionRepo.findById(message.subscriptionId);
      if (subscription) {
        subscription.activate();
        await this.subscriptionRepo.save(subscription);
      }

      // 3. Emitir evento asíncrono para fulfillment y notificaciones
      await this.messageBroker.publish(QUEUES.PAYMENT_SUCCEEDED, {
        paymentOrderId: paymentOrder.id,
        subscriptionId: message.subscriptionId,
        customerId: message.customerId,
        externalTransactionId: externalTxId,
        amountCents: message.amountCents,
        currency: message.currency,
      });

      this.logger.log(`[Consumer] Cobro exitoso para suscripción "${message.subscriptionId}". Publicado: ${QUEUES.PAYMENT_SUCCEEDED}`);
    } else {
      paymentOrder.markAsFailed('Fondos insuficientes o tarjeta rechazada por la pasarela.');
      await this.paymentOrderRepo.save(paymentOrder);

      await this.messageBroker.publish(QUEUES.PAYMENT_FAILED, {
        paymentOrderId: paymentOrder.id,
        subscriptionId: message.subscriptionId,
        customerId: message.customerId,
        reason: paymentOrder.errorMessage,
      });

      this.logger.warn(`[Consumer] Cobro fallido para suscripción "${message.subscriptionId}". Publicado: ${QUEUES.PAYMENT_FAILED}`);
    }
  }
}
