import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class CancelSubscriptionDto {
  @ApiProperty({
    example: 'Viaje prolongado fuera del país',
    description: 'Motivo opcional de cancelación de la renovación',
    required: false,
  })
  @IsOptional()
  @IsString()
  reason?: string;
}
