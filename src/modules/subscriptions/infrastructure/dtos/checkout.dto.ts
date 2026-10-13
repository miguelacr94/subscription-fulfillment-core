import {
  IsNotEmpty,
  IsEnum,
  IsString,
  IsNumber,
  Min,
  Max,
  ValidateNested,
  Length,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentGatewayProvider } from '@modules/payments/domain/value-objects/payment-status.vo';

export class PaymentMethodDto {
  @ApiProperty({ description: 'Pasarela de pago', enum: PaymentGatewayProvider, example: PaymentGatewayProvider.TRELI })
  @IsEnum(PaymentGatewayProvider)
  readonly provider!: PaymentGatewayProvider;

  @ApiProperty({ description: 'Token de la tarjeta devuelto por el SDK de la pasarela', example: 'tok_card_test_123' })
  @IsString()
  @IsNotEmpty()
  readonly gatewayCardToken!: string;

  @ApiProperty({ description: 'Franquicia de la tarjeta', example: 'VISA' })
  @IsString()
  @IsNotEmpty()
  readonly cardBrand!: string;

  @ApiProperty({ description: 'Últimos 4 dígitos de la tarjeta', example: '4242' })
  @IsString()
  @Length(4, 4)
  readonly last4!: string;

  @ApiProperty({ description: 'Mes de expiración (1-12)', example: 12 })
  @IsNumber()
  @Min(1)
  @Max(12)
  readonly expMonth!: number;

  @ApiProperty({ description: 'Año de expiración', example: 2029 })
  @IsNumber()
  @Min(2026)
  readonly expYear!: number;
}

export class CheckoutDto {
  @ApiProperty({ description: 'ID del plan a contratar', example: 'plan-prep-annual-12' })
  @IsString()
  @IsNotEmpty()
  readonly planId!: string;

  @ApiProperty({ description: 'Datos del método de pago tokenizado', type: PaymentMethodDto })
  @ValidateNested()
  @Type(() => PaymentMethodDto)
  readonly paymentMethod!: PaymentMethodDto;
}
