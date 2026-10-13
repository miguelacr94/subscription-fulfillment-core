import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@core/infrastructure/auth/roles.enum';
import { MonthlyPeriodId } from '@modules/fulfillment/domain/value-objects/monthly-period-id.vo';
import { MonthlyPeriod } from '@modules/fulfillment/domain/models/monthly-period.model';
import { CreatePeriodDto } from './dtos/create-period.dto';
import { DispatchOrderDto } from './dtos/dispatch-order.dto';

export interface AdminCustomerSummary {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly role: UserRole;
  readonly activeSubscriptionsCount: number;
}

export interface AdminFulfillmentSummary {
  readonly id: string;
  readonly subscriptionId: string;
  readonly periodCode: string;
  readonly status: string;
  readonly carrier?: string;
  readonly trackingNumber?: string;
}

export interface PlatformMetrics {
  readonly totalCustomers: number;
  readonly totalActiveSubscriptions: number;
  readonly estimatedMrrUsd: number;
  readonly scheduledBoxesCount: number;
  readonly dispatchedBoxesCount: number;
}

@Injectable()
export class AdminService {
  // Almacenamiento en memoria para demostración y testing
  private usersRoleStore: Map<string, UserRole> = new Map([
    ['user-admin-1', UserRole.ADMIN],
    ['user-super-1', UserRole.SUPERADMIN],
  ]);

  private periodsStore: MonthlyPeriod[] = [
    new MonthlyPeriod({
      id: MonthlyPeriodId.create('2026-10'),
      themeTitle: 'Caja Selección Especial de Café',
      cutoffDate: new Date('2026-10-20T23:59:59Z'),
      shippingStartDate: new Date('2026-10-25T00:00:00Z'),
      shippingEndDate: new Date('2026-10-30T23:59:59Z'),
      isLocked: false,
    }),
  ];

  private fulfillmentsStore: Map<string, AdminFulfillmentSummary> = new Map([
    [
      'ful-001',
      {
        id: 'ful-001',
        subscriptionId: 'sub-101',
        periodCode: '2026-10',
        status: 'IN_PREPARATION',
      },
    ],
  ]);

  public getCustomers(): AdminCustomerSummary[] {
    return [
      {
        id: 'cust-101',
        email: 'cliente1@procode.dev',
        fullName: 'Carlos Mendoza',
        role: this.usersRoleStore.get('cust-101') ?? UserRole.USER,
        activeSubscriptionsCount: 1,
      },
      {
        id: 'cust-102',
        email: 'cliente2@procode.dev',
        fullName: 'Lucía Torres',
        role: this.usersRoleStore.get('cust-102') ?? UserRole.USER,
        activeSubscriptionsCount: 2,
      },
    ];
  }

  public getFulfillments(): AdminFulfillmentSummary[] {
    return Array.from(this.fulfillmentsStore.values());
  }

  public dispatchFulfillment(id: string, dto: DispatchOrderDto): AdminFulfillmentSummary {
    const existing = this.fulfillmentsStore.get(id);
    if (!existing) {
      throw new NotFoundException(`Orden de despacho "${id}" no encontrada.`);
    }

    const updated: AdminFulfillmentSummary = {
      ...existing,
      status: 'DISPATCHED',
      carrier: dto.carrier,
      trackingNumber: dto.trackingNumber,
    };

    this.fulfillmentsStore.set(id, updated);
    return updated;
  }

  public createPeriod(dto: CreatePeriodDto): MonthlyPeriod {
    const period = new MonthlyPeriod({
      id: MonthlyPeriodId.create(dto.code),
      themeTitle: dto.themeTitle,
      cutoffDate: new Date(dto.cutoffDate),
      shippingStartDate: new Date(dto.shippingStartDate),
      shippingEndDate: new Date(dto.shippingEndDate),
      isLocked: false,
    });

    this.periodsStore.push(period);
    return period;
  }

  public changeUserRole(userId: string, newRole: UserRole): { userId: string; role: UserRole } {
    this.usersRoleStore.set(userId, newRole);
    return { userId, role: newRole };
  }

  public getPlatformMetrics(): PlatformMetrics {
    const customers = this.getCustomers();
    const fulfillments = this.getFulfillments();

    const activeSubs = customers.reduce((sum, c) => sum + c.activeSubscriptionsCount, 0);

    return {
      totalCustomers: customers.length,
      totalActiveSubscriptions: activeSubs,
      estimatedMrrUsd: activeSubs * 49.99,
      scheduledBoxesCount: fulfillments.filter((f) => f.status === 'SCHEDULED').length,
      dispatchedBoxesCount: fulfillments.filter((f) => f.status === 'DISPATCHED').length,
    };
  }
}
