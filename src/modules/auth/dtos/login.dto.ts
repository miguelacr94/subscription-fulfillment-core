import { IsEmail, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole } from '@core/infrastructure/auth/roles.enum';

export class LoginDto {
  @ApiProperty({ description: 'Correo del usuario', example: 'admin@procode.dev' })
  @IsEmail()
  @IsNotEmpty()
  readonly email!: string;

  @ApiPropertyOptional({
    description: 'Rol para simulación/pruebas (USER, ADMIN, SUPERADMIN)',
    enum: UserRole,
    default: UserRole.USER,
  })
  @IsEnum(UserRole)
  @IsOptional()
  readonly role?: UserRole;
}
