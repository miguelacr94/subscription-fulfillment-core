import { Controller, Get, UseGuards, UnauthorizedException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { QueriesService, UserSubscriptionSummary, UserFulfillmentSummary } from './queries.service';
import { JwtAuthGuard } from '@core/infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/infrastructure/auth/guards/roles.guard';
import { Roles } from '@core/infrastructure/auth/decorators/roles.decorator';
import { CurrentUser } from '@core/infrastructure/auth/decorators/current-user.decorator';
import { UserRole } from '@core/infrastructure/auth/roles.enum';
import { AuthenticatedUser } from '@core/infrastructure/auth/interfaces/jwt-payload.interface';

@ApiTags('User Queries & Self-Service')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('queries')
export class QueriesController {
  constructor(private readonly queriesService: QueriesService) {}

  @Get('me')
  @Roles(UserRole.USER)
  @ApiOperation({ summary: 'Consultar información del perfil autenticado' })
  @ApiResponse({ status: 200, description: 'Perfil del usuario obtenido' })
  getMyProfile(@CurrentUser() user?: AuthenticatedUser) {
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.queriesService.getMyProfile(user);
  }

  @Get('my-subscriptions')
  @Roles(UserRole.USER)
  @ApiOperation({ summary: 'Consultar suscripciones activas del usuario autenticado' })
  @ApiResponse({ status: 200, description: 'Listado de suscripciones del cliente' })
  getMySubscriptions(@CurrentUser() user?: AuthenticatedUser): UserSubscriptionSummary[] {
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.queriesService.getMySubscriptions(user);
  }

  @Get('my-fulfillments')
  @Roles(UserRole.USER)
  @ApiOperation({ summary: 'Consultar entregas y números de guía de cajitas del usuario' })
  @ApiResponse({ status: 200, description: 'Historial y tracking de despachos del cliente' })
  getMyFulfillments(@CurrentUser() user?: AuthenticatedUser): UserFulfillmentSummary[] {
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.queriesService.getMyFulfillments(user);
  }
}
