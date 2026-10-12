import { AllocateMonthlyBoxUseCase } from './allocate-monthly-box.use-case';
import { FulfillmentRepositoryPort } from '../../domain/ports/outbound/fulfillment-repository.port';
import { FulfillmentOrder } from '../../domain/models/fulfillment-order.model';
import { MonthlyPeriodId } from '../../domain/value-objects/monthly-period-id.vo';
import { MonthlyPeriod } from '../../domain/models/monthly-period.model';
import { FulfillmentStatus } from '../../domain/value-objects/fulfillment-status.vo';

class InMemoryFulfillmentRepository implements FulfillmentRepositoryPort {
  private readonly items: FulfillmentOrder[] = [];

  async save(order: FulfillmentOrder): Promise<void> {
    const existingIndex = this.items.findIndex(
      (item) => item.subscriptionId === order.subscriptionId && item.periodId.equals(order.periodId),
    );
    if (existingIndex >= 0) {
      this.items[existingIndex] = order;
    } else {
      this.items.push(order);
    }
  }

  async findById(id: string): Promise<FulfillmentOrder | null> {
    return this.items.find((i) => i.id === id) || null;
  }

  async findBySubscriptionAndPeriod(
    subscriptionId: string,
    periodId: MonthlyPeriodId,
  ): Promise<FulfillmentOrder | null> {
    return (
      this.items.find((i) => i.subscriptionId === subscriptionId && i.periodId.equals(periodId)) ||
      null
    );
  }

  async findBySubscriptionId(subscriptionId: string): Promise<readonly FulfillmentOrder[]> {
    return this.items.filter((i) => i.subscriptionId === subscriptionId);
  }

  async findByPeriodAndStatus(
    periodId: MonthlyPeriodId,
    status: FulfillmentStatus,
  ): Promise<readonly FulfillmentOrder[]> {
    return this.items.filter((i) => i.periodId.equals(periodId) && i.status === status);
  }
}

describe('AllocateMonthlyBoxUseCase', () => {
  let useCase: AllocateMonthlyBoxUseCase;
  let repo: InMemoryFulfillmentRepository;

  const createPeriod = (cutoff = new Date('2026-10-20T23:59:59Z')): MonthlyPeriod => {
    return new MonthlyPeriod({
      id: MonthlyPeriodId.create('2026-10'),
      themeTitle: 'Cajita Especial de Aniversario',
      cutoffDate: cutoff,
      shippingStartDate: new Date('2026-10-25T00:00:00Z'),
      shippingEndDate: new Date('2026-10-30T23:59:59Z'),
      isLocked: false,
    });
  };

  beforeEach(() => {
    repo = new InMemoryFulfillmentRepository();
    useCase = new AllocateMonthlyBoxUseCase(repo);
  });

  it('should allocate box to current period when reference date is before cutoff', async () => {
    const period = createPeriod();
    const beforeCutoff = new Date('2026-10-15T12:00:00Z');

    const result = await useCase.execute({
      subscriptionId: 'sub-001',
      customerId: 'cust-999',
      requestedPeriod: period,
      referenceDate: beforeCutoff,
    });

    expect(result.isSuccess).toBe(true);
    const order = result.getValue();
    expect(order.periodId.code).toBe('2026-10');
    expect(order.status).toBe(FulfillmentStatus.SCHEDULED);
  });

  it('should automatically assign to the NEXT period when reference date is after cutoff', async () => {
    const period = createPeriod();
    const afterCutoff = new Date('2026-10-22T10:00:00Z');

    const result = await useCase.execute({
      subscriptionId: 'sub-001',
      customerId: 'cust-999',
      requestedPeriod: period,
      referenceDate: afterCutoff,
    });

    expect(result.isSuccess).toBe(true);
    const order = result.getValue();
    expect(order.periodId.code).toBe('2026-11'); // Noviembre 2026!
  });

  it('should reject duplicate allocation for the same subscription and period', async () => {
    const period = createPeriod();
    const beforeCutoff = new Date('2026-10-15T12:00:00Z');

    const first = await useCase.execute({
      subscriptionId: 'sub-001',
      customerId: 'cust-999',
      requestedPeriod: period,
      referenceDate: beforeCutoff,
    });
    expect(first.isSuccess).toBe(true);

    const second = await useCase.execute({
      subscriptionId: 'sub-001',
      customerId: 'cust-999',
      requestedPeriod: period,
      referenceDate: beforeCutoff,
    });

    expect(second.isSuccess).toBe(false);
    expect(second.error?.errorCode).toBe('DUPLICATE_FULFILLMENT_PERIOD');
  });

  it('should support multiple subscriptions for the same customer without collision', async () => {
    const period = createPeriod();
    const beforeCutoff = new Date('2026-10-15T12:00:00Z');

    // Suscripción 1: Caja de Café
    const resSub1 = await useCase.execute({
      subscriptionId: 'sub-coffee-1',
      customerId: 'cust-multibox',
      requestedPeriod: period,
      referenceDate: beforeCutoff,
    });

    // Suscripción 2: Caja de Libros
    const resSub2 = await useCase.execute({
      subscriptionId: 'sub-books-2',
      customerId: 'cust-multibox',
      requestedPeriod: period,
      referenceDate: beforeCutoff,
    });

    expect(resSub1.isSuccess).toBe(true);
    expect(resSub2.isSuccess).toBe(true);
    expect(resSub1.getValue().id).not.toBe(resSub2.getValue().id);
    expect(resSub1.getValue().subscriptionId).toBe('sub-coffee-1');
    expect(resSub2.getValue().subscriptionId).toBe('sub-books-2');
  });
});
