import {
  Controller,
  Put,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@core/infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/infrastructure/auth/guards/roles.guard';
import { Roles } from '@core/infrastructure/auth/decorators/roles.decorator';
import { CurrentUser } from '@core/infrastructure/auth/decorators/current-user.decorator';
import { UserRole } from '@core/infrastructure/auth/roles.enum';
import { AuthenticatedUser } from '@core/infrastructure/auth/interfaces/jwt-payload.interface';
import { UpdateShippingAddressDto } from './infrastructure/dtos/update-shipping-address.dto';
import {
  UpdateShippingAddressUseCase,
  UpdateShippingAddressOutput,
} from './application/use-cases/update-shipping-address.use-case';

@ApiTags('Customers & Self-Service Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('customers')
export class CustomersController {
  constructor(private readonly updateAddressUseCase: UpdateShippingAddressUseCase) {}

  @Put('address')
  @Roles(UserRole.USER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Actualizar dirección de entrega antes del corte mensual (Requiere rol USER)',
  })
  @ApiResponse({ status: 200, description: 'Dirección de envío actualizada con éxito' })
  @ApiResponse({ status: 400, description: 'Dirección inválida' })
  async updateAddress(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Body() dto: UpdateShippingAddressDto,
  ): Promise<UpdateShippingAddressOutput> {
    if (!user) {
      throw new UnauthorizedException();
    }

    const result = await this.updateAddressUseCase.execute({
      customerId: user.userId,
      userEmail: user.email,
      street: dto.street,
      city: dto.city,
      state: dto.state,
      postalCode: dto.postalCode,
      country: dto.country,
      additionalInfo: dto.additionalInfo,
    });

    if (!result.isSuccess) {
      throw new BadRequestException(result.error?.message);
    }

    return result.getValue();
  }
}
