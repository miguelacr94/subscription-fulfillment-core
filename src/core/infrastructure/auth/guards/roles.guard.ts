import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole, hasRequiredRole } from '../roles.enum';
import { AuthenticatedUser } from '../interfaces/jwt-payload.interface';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const user = request.user;

    if (!user || !user.role) {
      throw new ForbiddenException('Usuario no identificado o sin rol asignado.');
    }

    const isAuthorized = hasRequiredRole(user.role, requiredRoles);

    if (!isAuthorized) {
      throw new ForbiddenException(
        `Acceso denegado. Se requiere uno de los siguientes roles: [${requiredRoles.join(', ')}]. Rol actual: ${user.role}.`,
      );
    }

    return true;
  }
}
