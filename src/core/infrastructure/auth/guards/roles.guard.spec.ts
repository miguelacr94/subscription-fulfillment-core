import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '../roles.enum';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const mockExecutionContext = (user?: { role: UserRole }): ExecutionContext => {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    } as unknown as ExecutionContext;
  };

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('should allow access if no roles are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const ctx = mockExecutionContext({ role: UserRole.USER });

    expect(guard.canActivate(ctx)).toBe(true);
  });

  describe('Endpoint requiring USER role', () => {
    beforeEach(() => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.USER]);
    });

    it('should allow USER', () => {
      const ctx = mockExecutionContext({ role: UserRole.USER });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should allow ADMIN (by hierarchy)', () => {
      const ctx = mockExecutionContext({ role: UserRole.ADMIN });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should allow SUPERADMIN (by hierarchy)', () => {
      const ctx = mockExecutionContext({ role: UserRole.SUPERADMIN });
      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  describe('Endpoint requiring ADMIN role', () => {
    beforeEach(() => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.ADMIN]);
    });

    it('should deny USER', () => {
      const ctx = mockExecutionContext({ role: UserRole.USER });
      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('should allow ADMIN', () => {
      const ctx = mockExecutionContext({ role: UserRole.ADMIN });
      expect(guard.canActivate(ctx)).toBe(true);
    });

    it('should allow SUPERADMIN', () => {
      const ctx = mockExecutionContext({ role: UserRole.SUPERADMIN });
      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  describe('Endpoint requiring SUPERADMIN role', () => {
    beforeEach(() => {
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.SUPERADMIN]);
    });

    it('should deny USER', () => {
      const ctx = mockExecutionContext({ role: UserRole.USER });
      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('should deny ADMIN', () => {
      const ctx = mockExecutionContext({ role: UserRole.ADMIN });
      expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
    });

    it('should allow SUPERADMIN', () => {
      const ctx = mockExecutionContext({ role: UserRole.SUPERADMIN });
      expect(guard.canActivate(ctx)).toBe(true);
    });
  });

  it('should throw ForbiddenException if user is missing', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([UserRole.USER]);
    const ctx = mockExecutionContext(undefined);

    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
