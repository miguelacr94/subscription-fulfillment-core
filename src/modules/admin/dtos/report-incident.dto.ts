import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ReportIncidentDto {
  @ApiProperty({
    example: 'Dirección errónea / Destinatario ausente en segundo intento de entrega',
    description: 'Motivo del incidente o reporte de devolución de la transportadora',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(5)
  reason!: string;
}
