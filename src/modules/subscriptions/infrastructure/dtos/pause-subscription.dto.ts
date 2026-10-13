import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty } from 'class-validator';

export class PauseSubscriptionDto {
  @ApiProperty({
    example: '2026-12-01T00:00:00Z',
    description: 'Fecha futura en la que la suscripción debe reanudarse automáticamente',
  })
  @IsDateString()
  @IsNotEmpty()
  resumeDate!: string;
}
