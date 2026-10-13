import { Injectable } from '@nestjs/common';
import { AuthenticatedUser } from '@core/infrastructure/auth/interfaces/jwt-payload.interface';

export interface UserSubscriptionSummary {
  readonly subscriptionId: string;
  readonly planName: string;
  readonly status: string;
  readonly billingCycle: string;
  readonly priceUsd: number;
  readonly nextDeliveryPeriod: string;
}

export interface UserFulfillmentSummary {
  readonly fulfillmentId: string;
  readonly periodCode: string;
  readonly themeTitle: string;
  readonly status: string;
  readonly carrier?: string;
  readonly trackingNumber?: string;
}

@Injectable()
export class QueriesService {
  public getMyProfile(user: AuthenticatedUser) {
    return {
      userId: user.userId,
      email: user.email,
      role: user.role,
      memberSince: '2026-10-12',
    };
  }

  public getMySubscriptions(user: AuthenticatedUser): UserSubscriptionSummary[] {
    return [
      {
        subscriptionId: `sub-${user.userId}-1`,
        planName: 'Caja Selección Cafés de Colombia',
        status: 'ACTIVE',
        billingCycle: 'MONTHLY',
        priceUsd: 49.99,
        nextDeliveryPeriod: '2026-11',
      },
    ];
  }

  public getMyFulfillments(user: AuthenticatedUser): UserFulfillmentSummary[] {
    return [
      {
        fulfillmentId: `ful-${user.userId}-oct`,
        periodCode: '2026-10',
        themeTitle: 'Caja Selección Especial de Café',
        status: 'DISPATCHED',
        carrier: 'Coordinadora / Servientrega',
        trackingNumber: 'TRACK-2026-CO-889900',
      },
      {
        fulfillmentId: `ful-${user.userId}-nov`,
        periodCode: '2026-11',
        themeTitle: 'Caja Selección Cafés de Nariño',
        status: 'SCHEDULED',
      },
    ];
  }
}
