import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DispatchOrderDto {
  @ApiProperty({ description: 'Nombre de la empresa transportadora', example: 'Coordinadora / Servientrega' })
  @IsString()
  @IsNotEmpty()
  readonly carrier!: string;

  @ApiProperty({ description: 'Número de guía de tracking', example: 'TRACK-CO-2026-998877' })
  @IsString()
  @IsNotEmpty()
  readonly trackingNumber!: string;
}
