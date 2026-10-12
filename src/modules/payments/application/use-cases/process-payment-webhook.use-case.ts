import * as crypto from 'crypto';
import { PaymentGatewayProvider, PaymentStatus } from '../../domain/value-objects/payment-status.vo';
import { PaymentOrderRepositoryPort } from '../../domain/ports/outbound/payment-order-repository.port';
import { IdempotencyRepositoryPort } from '../../domain/ports/outbound/idempotency-repository.port';
import { AllocateMonthlyBoxUseCase } from '@modules/fulfillment/application/use-cases/allocate-monthly-box.use-case';
import { MonthlyPeriod } from '@modules/fulfillment/domain/models/monthly-period.model';
import { Result } from '@core/domain/result/result';
import { DomainException } from '@core/domain/exceptions/domain.exception';

export class InvalidWebhookSignatureException extends DomainException {
  public readonly errorCode = 'INVALID_WEBHOOK_SIGNATURE';
  constructor() {
    super('La firma HMAC del webhook es inválida o fue manipulada.');
  }
}

export class PaymentOrderNotFoundException extends DomainException {
  public readonly errorCode = 'PAYMENT_ORDER_NOT_FOUND';
  constructor(externalTransactionId: string) {
    super(`No se encontró la orden de pago asociada a la transacción "${externalTransactionId}".`);
  }
}

export interface ProcessWebhookInput {
  provider: PaymentGatewayProvider;
  rawPayload: string;
  signatureHeader: string;
  secretKey: string;
  eventId: string;
  externalTransactionId: string;
  paymentStatus: 'succeeded' | 'failed';
  currentMonthlyPeriod?: MonthlyPeriod;
}

export interface ProcessWebhookOutput {
  status: 'PROCESSED' | 'IGNORED_DUPLICATE';
  paymentOrderId?: string;
  fulfillmentOrderId?: string;
}

export class ProcessPaymentWebhookUseCase {
  constructor(
    private readonly paymentOrderRepo: PaymentOrderRepositoryPort,
    private readonly idempotencyRepo: IdempotencyRepositoryPort,
    private readonly allocateBoxUseCase?: AllocateMonthlyBoxUseCase,
  ) {}

  public async execute(input: ProcessWebhookInput): Promise<Result<ProcessWebhookOutput, DomainException>> {
    // 1. Verificación Criptográfica Segura de Firma HMAC con timingSafeEqual
    const isValidSignature = this.verifyHmacSignature(
      input.rawPayload,
      input.signatureHeader,
      input.secretKey,
    );

    if (!isValidSignature) {
      return Result.fail(new InvalidWebhookSignatureException());
    }

    // 2. Control Estricto de Idempotencia (Prevención de At-least-once delivery duplicates)
    const existingKey = await this.idempotencyRepo.findKey(input.eventId, input.provider);
    if (existingKey) {
      return Result.ok({ status: 'IGNORED_DUPLICATE' });
    }

    // 3. Buscar la orden de pago asociada
    const paymentOrder = await this.paymentOrderRepo.findByExternalTransactionId(input.externalTransactionId);
    if (!paymentOrder) {
      return Result.fail(new PaymentOrderNotFoundException(input.externalTransactionId));
    }

    let allocatedBoxId: string | undefined;

    // 4. Actualizar estado del pago
    if (input.paymentStatus === 'succeeded') {
      paymentOrder.markAsPaid(input.externalTransactionId, new Date());
      await this.paymentOrderRepo.save(paymentOrder);

      // 5. Asignar caja mensual si el período está disponible y el use case fue inyectado
      if (this.allocateBoxUseCase && input.currentMonthlyPeriod) {
        const allocResult = await this.allocateBoxUseCase.execute({
          subscriptionId: paymentOrder.subscriptionId,
          customerId: paymentOrder.customerId,
          requestedPeriod: input.currentMonthlyPeriod,
        });

        if (allocResult.isSuccess) {
          allocatedBoxId = allocResult.getValue().id;
        }
      }
    } else {
      paymentOrder.markAsFailed('Fallo reportado por la pasarela de pagos.');
      await this.paymentOrderRepo.save(paymentOrder);
    }

    // 6. Registrar la clave de idempotencia en BD tras procesar exitosamente
    const now = new Date();
    await this.idempotencyRepo.saveKey({
      key: input.eventId,
      scope: input.provider,
      responseStatusCode: 200,
      responseBody: JSON.stringify({ status: PaymentStatus.PAID }),
      createdAt: now,
      expiresAt: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 30), // 30 días
    });

    return Result.ok({
      status: 'PROCESSED',
      paymentOrderId: paymentOrder.id,
      fulfillmentOrderId: allocatedBoxId,
    });
  }

  private verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
    try {
      const hmac = crypto.createHmac('sha256', secret);
      hmac.update(payload);
      const expectedSignature = hmac.digest('hex');

      const sigBuffer = Buffer.from(signature, 'utf8');
      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

      if (sigBuffer.length !== expectedBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(sigBuffer, expectedBuffer);
    } catch {
      return false;
    }
  }
}
