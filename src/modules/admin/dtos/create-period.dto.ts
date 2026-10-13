import { IsNotEmpty, IsString, Matches, IsDateString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePeriodDto {
  @ApiProperty({ description: 'Código del período (YYYY-MM)', example: '2026-11' })
  @IsString()
  @Matches(/^(\d{4})-(0[1-9]|1[0-2])$/, {
    message: 'El código de período debe tener formato YYYY-MM (ej. 2026-11)',
  })
  readonly code!: string;

  @ApiProperty({ description: 'Tema temático de la cajita del mes', example: 'Caja Selección Cafés de Nariño' })
  @IsString()
  @IsNotEmpty()
  readonly themeTitle!: string;

  @ApiProperty({ description: 'Fecha límite de corte para empaque', example: '2026-11-20T23:59:59Z' })
  @IsDateString()
  readonly cutoffDate!: string;

  @ApiProperty({ description: 'Fecha de inicio de envíos', example: '2026-11-25T00:00:00Z' })
  @IsDateString()
  readonly shippingStartDate!: string;

  @ApiProperty({ description: 'Fecha límite de envíos', example: '2026-11-30T23:59:59Z' })
  @IsDateString()
  readonly shippingEndDate!: string;
}
