import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRole } from '@core/infrastructure/auth/roles.enum';
import { AuthenticatedUser } from '@core/infrastructure/auth/interfaces/jwt-payload.interface';
import { JwtTokenService } from '@core/infrastructure/auth/services/jwt-token.service';

export interface LoginResult {
  readonly accessToken: string;
  readonly user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  constructor(private readonly jwtTokenService: JwtTokenService) {}

  public generateToken(userId: string, email: string, role: UserRole): string {
    return this.jwtTokenService.sign({
      sub: userId,
      email,
      role,
    });
  }

  public async loginMock(email: string, role: UserRole = UserRole.USER): Promise<LoginResult> {
    if (!email || !email.includes('@')) {
      throw new UnauthorizedException('Correo electrónico inválido.');
    }

    const userId = `user-${Buffer.from(email).toString('hex').substring(0, 10)}`;
    const accessToken = await this.generateToken(userId, email, role);

    return {
      accessToken,
      user: {
        userId,
        email,
        role,
      },
    };
  }
}
