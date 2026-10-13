import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { JwtPayload } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtTokenService {
  private readonly secret: string;
  private readonly expiresInSeconds: number;

  constructor(config: ConfigService) {
    this.secret = config.get<string>(
      'JWT_SECRET',
      'super_secret_jwt_key_change_in_production_32bytes_min',
    );
    this.expiresInSeconds = 900; // 15 minutos por defecto
  }

  public sign(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const now = Math.floor(Date.now() / 1000);
    const fullPayload: JwtPayload = {
      ...payload,
      iat: now,
      exp: now + this.expiresInSeconds,
    };

    const header = { alg: 'HS256', typ: 'JWT' };
    const encodedHeader = this.base64UrlEncode(JSON.stringify(header));
    const encodedPayload = this.base64UrlEncode(JSON.stringify(fullPayload));

    const signature = this.createSignature(`${encodedHeader}.${encodedPayload}`);
    return `${encodedHeader}.${encodedPayload}.${signature}`;
  }

  public verify(token: string): JwtPayload {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Formato de token inválido.');
    }

    const [encodedHeader, encodedPayload, receivedSignature] = parts;

    if (!encodedHeader || !encodedPayload || !receivedSignature) {
      throw new UnauthorizedException('Token incompleto.');
    }

    const expectedSignature = this.createSignature(`${encodedHeader}.${encodedPayload}`);

    const receivedBuffer = Buffer.from(receivedSignature, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      throw new UnauthorizedException('Firma de token inválida.');
    }

    try {
      const payloadJson = this.base64UrlDecode(encodedPayload);
      const payload = JSON.parse(payloadJson) as JwtPayload;

      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        throw new UnauthorizedException('Token expirado.');
      }

      return payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Error al decodificar el payload del token.');
    }
  }

  private createSignature(data: string): string {
    return crypto
      .createHmac('sha256', this.secret)
      .update(data)
      .digest('base64url');
  }

  private base64UrlEncode(str: string): string {
    return Buffer.from(str, 'utf8').toString('base64url');
  }

  private base64UrlDecode(str: string): string {
    return Buffer.from(str, 'base64url').toString('utf8');
  }
}
