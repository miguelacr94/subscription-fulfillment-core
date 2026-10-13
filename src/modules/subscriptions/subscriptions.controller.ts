import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CheckoutDto } from './infrastructure/dtos/checkout.dto';
import { CheckoutSubscriptionUseCase, CheckoutSubscriptionOutput } from './application/use-cases/checkout-subscription.use-case';
import { JwtAuthGuard } from '@core/infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/infrastructure/auth/guards/roles.guard';
import { Roles } from '@core/infrastructure/auth/decorators/roles.decorator';
import { Public } from '@core/infrastructure/auth/decorators/public.decorator';
import { CurrentUser } from '@core/infrastructure/auth/decorators/current-user.decorator';
import { UserRole } from '@core/infrastructure/auth/roles.enum';
import { AuthenticatedUser } from '@core/infrastructure/auth/interfaces/jwt-payload.interface';

@ApiTags('Subscriptions & Checkout')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly checkoutUseCase: CheckoutSubscriptionUseCase) {}

  @Public()
  @Get('plans')
  @ApiOperation({ summary: 'Consultar catálogo público de planes (Mensual, Trimestral, Anual prepago)' })
  @ApiResponse({ status: 200, description: 'Catálogo de planes' })
  getPlans() {
    return [
      {
        id: 'plan-monthly-1',
        code: 'PLAN_MONTHLY_COFFEE',
        name: 'Plan Mensual Recurrente',
        description: '1 cajita temática de café cada mes. Cancela cuando quieras.',
        billingCycle: 'MONTHLY',
        isPrepaid: false,
        totalBoxesPerCycle: 1,
        priceUsd: 49.99,
      },
      {
        id: 'plan-prep-quarterly-3',
        code: 'PLAN_QUARTERLY_PREPAID',
        name: 'Plan Trimestral Prepago (3 Cajitas)',
        description: '1 cobro único que cubre 3 meses de cajitas con 10% de descuento.',
        billingCycle: 'QUARTERLY',
        isPrepaid: true,
        totalBoxesPerCycle: 3,
        priceUsd: 134.99,
      },
      {
        id: 'plan-prep-annual-12',
        code: 'PLAN_ANNUAL_PREPAID',
        name: 'Plan Anual Prepago (12 Cajitas)',
        description: '1 cobro único que cubre el año completo (12 cajitas) con 20% de descuento.',
        billingCycle: 'ANNUAL',
        isPrepaid: true,
        totalBoxesPerCycle: 12,
        priceUsd: 479.88,
      },
    ];
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.USER)
  @Post('checkout')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Iniciar checkout y compra de suscripción (desacoplado y encolado en RabbitMQ)',
  })
  @ApiResponse({ status: 202, description: 'Orden recibida y encolada para cobro asíncrono' })
  @ApiResponse({ status: 400, description: 'Plan inválido o datos incorrectos' })
  async checkout(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Body() dto: CheckoutDto,
  ): Promise<CheckoutSubscriptionOutput> {
    if (!user) {
      throw new UnauthorizedException();
    }

    const result = await this.checkoutUseCase.execute({
      customerId: user.userId,
      planId: dto.planId,
      paymentMethod: {
        provider: dto.paymentMethod.provider,
        gatewayCardToken: dto.paymentMethod.gatewayCardToken,
        cardBrand: dto.paymentMethod.cardBrand,
        last4: dto.paymentMethod.last4,
        expMonth: dto.paymentMethod.expMonth,
        expYear: dto.paymentMethod.expYear,
      },
    });

    if (!result.isSuccess) {
      throw new BadRequestException(result.error?.message);
    }

    return result.getValue();
  }
}
