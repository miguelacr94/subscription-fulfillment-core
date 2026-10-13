import { IsEnum, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { UserRole } from '@core/infrastructure/auth/roles.enum';

export class ChangeUserRoleDto {
  @ApiProperty({
    description: 'Nuevo rol a asignar (USER, ADMIN, SUPERADMIN)',
    enum: UserRole,
    example: UserRole.ADMIN,
  })
  @IsEnum(UserRole)
  @IsNotEmpty()
  readonly role!: UserRole;
}
