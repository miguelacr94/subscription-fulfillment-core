import * as crypto from 'crypto';
import { ProcessPaymentWebhookUseCase } from './process-payment-webhook.use-case';
import { PaymentOrderRepositoryPort } from '../../domain/ports/outbound/payment-order-repository.port';
import { IdempotencyRepositoryPort, IdempotencyRecord } from '../../domain/ports/outbound/idempotency-repository.port';
import { PaymentOrder } from '../../domain/models/payment-order.model';
import { PaymentStatus, PaymentGatewayProvider } from '../../domain/value-objects/payment-status.vo';
import { Money } from '@modules/subscriptions/domain/value-objects/money.vo';

class InMemoryPaymentOrderRepo implements PaymentOrderRepositoryPort {
  private items: PaymentOrder[] = [];

  add(order: PaymentOrder): void {
    this.items.push(order);
  }

  async save(paymentOrder: PaymentOrder): Promise<void> {
    const idx = this.items.findIndex((i) => i.id === paymentOrder.id);
    if (idx >= 0) {
      this.items[idx] = paymentOrder;
    } else {
      this.items.push(paymentOrder);
    }
  }

  async findById(id: string): Promise<PaymentOrder | null> {
    return this.items.find((i) => i.id === id) || null;
  }

  async findByExternalTransactionId(txId: string): Promise<PaymentOrder | null> {
    return this.items.find((i) => i.externalTransactionId === txId) || null;
  }

  async findBySubscriptionId(subId: string): Promise<readonly PaymentOrder[]> {
    return this.items.filter((i) => i.subscriptionId === subId);
  }
}

class InMemoryIdempotencyRepo implements IdempotencyRepositoryPort {
  private records: IdempotencyRecord[] = [];

  async findKey(key: string, scope: string): Promise<IdempotencyRecord | null> {
    return this.records.find((r) => r.key === key && r.scope === scope) || null;
  }

  async saveKey(record: IdempotencyRecord): Promise<void> {
    this.records.push(record);
  }
}

describe('ProcessPaymentWebhookUseCase', () => {
  let useCase: ProcessPaymentWebhookUseCase;
  let paymentRepo: InMemoryPaymentOrderRepo;
  let idempotencyRepo: InMemoryIdempotencyRepo;

  const secret = 'treli_super_secret_webhook_key_2026';
  const rawPayload = JSON.stringify({ id: 'evt-999', event: 'payment.succeeded', tx: 'tx-abc-123' });
  const signature = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');

  beforeEach(() => {
    paymentRepo = new InMemoryPaymentOrderRepo();
    idempotencyRepo = new InMemoryIdempotencyRepo();

    paymentRepo.add(
      new PaymentOrder({
        id: 'po-001',
        subscriptionId: 'sub-777',
        customerId: 'cust-888',
        amount: Money.fromCents(3500, 'USD'),
        provider: PaymentGatewayProvider.TRELI,
        externalTransactionId: 'tx-abc-123',
        status: PaymentStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    useCase = new ProcessPaymentWebhookUseCase(paymentRepo, idempotencyRepo);
  });

  it('should process webhook, verify HMAC with timingSafeEqual and mark order as PAID', async () => {
    const result = await useCase.execute({
      provider: PaymentGatewayProvider.TRELI,
      rawPayload,
      signatureHeader: signature,
      secretKey: secret,
      eventId: 'evt-999',
      externalTransactionId: 'tx-abc-123',
      paymentStatus: 'succeeded',
    });

    expect(result.isSuccess).toBe(true);
    expect(result.getValue().status).toBe('PROCESSED');

    const updated = await paymentRepo.findById('po-001');
    expect(updated?.status).toBe(PaymentStatus.PAID);
  });

  it('should return IGNORED_DUPLICATE when the same webhook eventId arrives again', async () => {
    // Primera llegada
    await useCase.execute({
      provider: PaymentGatewayProvider.TRELI,
      rawPayload,
      signatureHeader: signature,
      secretKey: secret,
      eventId: 'evt-999',
      externalTransactionId: 'tx-abc-123',
      paymentStatus: 'succeeded',
    });

    // Segunda llegada (duplicada)
    const secondResult = await useCase.execute({
      provider: PaymentGatewayProvider.TRELI,
      rawPayload,
      signatureHeader: signature,
      secretKey: secret,
      eventId: 'evt-999',
      externalTransactionId: 'tx-abc-123',
      paymentStatus: 'succeeded',
    });

    expect(secondResult.isSuccess).toBe(true);
    expect(secondResult.getValue().status).toBe('IGNORED_DUPLICATE');
  });

  it('should reject webhook with invalid signature', async () => {
    const result = await useCase.execute({
      provider: PaymentGatewayProvider.TRELI,
      rawPayload,
      signatureHeader: 'tampered_signature_attacker',
      secretKey: secret,
      eventId: 'evt-fake',
      externalTransactionId: 'tx-abc-123',
      paymentStatus: 'succeeded',
    });

    expect(result.isSuccess).toBe(false);
    expect(result.error?.errorCode).toBe('INVALID_WEBHOOK_SIGNATURE');
  });
});
