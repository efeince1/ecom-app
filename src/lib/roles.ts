export const ROLES_CLAIM = "https://minicommerce.app/roles";

const ADMIN_ROLES = ["admin", "superadmin"];

export function getRoles(user?: Record<string, unknown> | null): string[] {
  const roles = user?.[ROLES_CLAIM];
  return Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : [];
}

export function isAdmin(user?: Record<string, unknown> | null): boolean {
  return getRoles(user).some((role) => ADMIN_ROLES.includes(role));
}