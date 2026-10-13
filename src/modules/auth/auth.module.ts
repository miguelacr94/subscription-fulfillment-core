import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtTokenService } from '@core/infrastructure/auth/services/jwt-token.service';
import { JwtAuthGuard } from '@core/infrastructure/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@core/infrastructure/auth/guards/roles.guard';

@Global()
@Module({
  imports: [ConfigModule],
  controllers: [AuthController],
  providers: [JwtTokenService, AuthService, JwtAuthGuard, RolesGuard],
  exports: [JwtTokenService, AuthService, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
