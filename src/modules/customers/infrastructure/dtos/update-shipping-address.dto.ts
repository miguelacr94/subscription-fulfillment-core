import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateShippingAddressDto {
  @ApiProperty({ example: 'Calle 100 # 15-20 Apto 401', description: 'Dirección o calle' })
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  street!: string;

  @ApiProperty({ example: 'Bogotá', description: 'Ciudad de destino' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'Cundinamarca', description: 'Departamento o región' })
  @IsString()
  @IsNotEmpty()
  state!: string;

  @ApiProperty({ example: '110111', description: 'Código postal' })
  @IsString()
  @IsNotEmpty()
  postalCode!: string;

  @ApiProperty({ example: 'Colombia', description: 'País' })
  @IsString()
  @IsNotEmpty()
  country!: string;

  @ApiProperty({ example: 'Torre 2 Apto 502, dejar en portería', required: false })
  @IsOptional()
  @IsString()
  additionalInfo?: string;
}
