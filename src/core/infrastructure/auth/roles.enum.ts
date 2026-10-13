export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
  SUPERADMIN = 'SUPERADMIN',
}

/**
 * Jerarquía de roles:
 * - SUPERADMIN tiene acceso a rutas de SUPERADMIN, ADMIN y USER.
 * - ADMIN tiene acceso a rutas de ADMIN y USER.
 * - USER solo tiene acceso a rutas de USER.
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  [UserRole.USER]: 1,
  [UserRole.ADMIN]: 2,
  [UserRole.SUPERADMIN]: 3,
};

export function hasRequiredRole(userRole: UserRole, requiredRoles: UserRole[]): boolean {
  if (requiredRoles.length === 0) {
    return true;
  }

  const userLevel = ROLE_HIERARCHY[userRole] ?? 0;

  // Si alguna de las opciones requeridas está al nivel o por debajo del nivel del usuario
  return requiredRoles.some((requiredRole) => {
    const requiredLevel = ROLE_HIERARCHY[requiredRole] ?? 999;
    return userLevel >= requiredLevel;
  });
}
