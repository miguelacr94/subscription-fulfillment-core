import { Subscription } from '../../domain/models/subscription.model';
import { SubscriptionStatus } from '../../domain/value-objects/subscription-status.vo';
import { SubscriptionRepositoryPort } from '../../domain/ports/outbound/subscription-repository.port';
import { PlanRepositoryPort } from '@modules/plans/domain/ports/outbound/plan-repository.port';
import { CustomerPaymentMethodRepositoryPort } from '@modules/payments/domain/ports/outbound/customer-payment-method-repository.port';
import { CustomerPaymentMethod } from '@modules/payments/domain/models/customer-payment-method.model';
import { PaymentGatewayProvider } from '@modules/payments/domain/value-objects/payment-status.vo';
import { MessageBrokerPort, QUEUES } from '@core/domain/ports/outbound/message-broker.port';
import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';
import { v4 as uuidv4 } from 'uuid';

export class PlanNotFoundException extends DomainException {
  public readonly errorCode = 'PLAN_NOT_FOUND';
  constructor(planId: string) {
    super(`El plan con ID "${planId}" no existe o está inactivo.`);
  }
}

export interface CheckoutPaymentMethodInput {
  provider: PaymentGatewayProvider;
  gatewayCardToken: string;
  cardBrand: string;
  last4: string;
  expMonth: number;
  expYear: number;
}

export interface CheckoutSubscriptionInput {
  customerId: string;
  planId: string;
  paymentMethod: CheckoutPaymentMethodInput;
  idempotencyKey?: string;
}

export interface CheckoutSubscriptionOutput {
  readonly checkoutSessionId: string;
  readonly subscriptionId: string;
  readonly status: SubscriptionStatus;
  readonly planName: string;
  readonly priceUsd: number;
  readonly isQueuedForAsyncProcessing: boolean;
  readonly message: string;
}

export class CheckoutSubscriptionUseCase {
  constructor(
    private readonly subscriptionRepo: SubscriptionRepositoryPort,
    private readonly planRepo: PlanRepositoryPort,
    private readonly paymentMethodRepo: CustomerPaymentMethodRepositoryPort,
    private readonly messageBroker: MessageBrokerPort,
  ) {}

  public async execute(
    input: CheckoutSubscriptionInput,
  ): Promise<Result<CheckoutSubscriptionOutput, DomainException>> {
    const plan = await this.planRepo.findById(input.planId);
    if (!plan || !plan.isActive) {
      return Result.fail(new PlanNotFoundException(input.planId));
    }

    const now = new Date();
    const paymentMethodId = uuidv4();
    const subscriptionId = uuidv4();
    const checkoutSessionId = input.idempotencyKey || uuidv4();

    // 1. Persistir el método de pago tokenizado en la bóveda segura
    const paymentMethod = new CustomerPaymentMethod({
      id: paymentMethodId,
      customerId: input.customerId,
      provider: input.paymentMethod.provider,
      gatewayCardToken: input.paymentMethod.gatewayCardToken,
      cardBrand: input.paymentMethod.cardBrand,
      last4: input.paymentMethod.last4,
      expMonth: input.paymentMethod.expMonth,
      expYear: input.paymentMethod.expYear,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    });
    await this.paymentMethodRepo.save(paymentMethod);

    // 2. Crear la suscripción en estado PENDING_PAYMENT
    const subscription = new Subscription({
      id: subscriptionId,
      customerId: input.customerId,
      planId: plan.id,
      status: SubscriptionStatus.PENDING_PAYMENT,
      billingCycle: plan.billingCycle,
      price: plan.price,
      createdAt: now,
      updatedAt: now,
    });
    await this.subscriptionRepo.save(subscription);

    // 3. Desacoplamiento asíncrono vía Colas (RabbitMQ):
    // Como las pasarelas pueden demorar, encolamos la solicitud de cobro
    await this.messageBroker.publish(QUEUES.PAYMENT_CHARGE_REQUESTED, {
      checkoutSessionId,
      subscriptionId,
      customerId: input.customerId,
      planId: plan.id,
      amountCents: plan.price.amountInCents,
      currency: plan.price.currency,
      paymentMethodId,
      gatewayCardToken: paymentMethod.gatewayCardToken,
      provider: paymentMethod.provider,
      createdAt: now.toISOString(),
    });

    return Result.ok({
      checkoutSessionId,
      subscriptionId,
      status: SubscriptionStatus.PENDING_PAYMENT,
      planName: plan.name,
      priceUsd: plan.price.decimalValue,
      isQueuedForAsyncProcessing: true,
      message: 'Compra recibida y enviada a la cola de procesamiento asíncrono con la pasarela de pagos.',
    });
  }
}
