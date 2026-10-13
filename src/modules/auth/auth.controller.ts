import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AuthService, LoginResult } from './auth.service';
import { LoginDto } from './dtos/login.dto';
import { Public } from '@core/infrastructure/auth/decorators/public.decorator';

@ApiTags('Authentication & Identity')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión y obtener JWT con rol (USER, ADMIN, SUPERADMIN)' })
  @ApiResponse({ status: 200, description: 'Token JWT generado exitosamente' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  async login(@Body() dto: LoginDto): Promise<LoginResult> {
    return this.authService.loginMock(dto.email, dto.role);
  }
}
