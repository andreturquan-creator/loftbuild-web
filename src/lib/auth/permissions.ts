import { PERMISSIONS, ROLES, type Permission, type Role } from '@/lib/api/types';

export { PERMISSIONS, ROLES };
export type { Permission, Role };

const ALL_PERMISSIONS = Object.values(PERMISSIONS) as readonly Permission[];

/**
 * Least-privilege matrix mirrored verbatim from the backend kernel
 * (`shared/auth/principal.ts`).
 *
 * The UI never *grants* access — the gateway remains the authority — but it
 * must not render actions the principal cannot perform, and it must not hide
 * pages the principal may use. Keeping the matrix identical means a role change
 * on the server never leaves a dangling affordance in the client.
 */
export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = Object.freeze({
  owner: ALL_PERMISSIONS,
  admin: ALL_PERMISSIONS.filter(
    (permission) =>
      permission !== PERMISSIONS.tenantCreate && permission !== PERMISSIONS.tenantClose,
  ),
  operator: Object.freeze([
    PERMISSIONS.tenantRead,
    PERMISSIONS.discoveryRead,
    PERMISSIONS.discoveryManage,
    PERMISSIONS.aiRead,
    PERMISSIONS.outreachRead,
    PERMISSIONS.outreachManage,
    PERMISSIONS.outreachDispatch,
  ]),
});

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function permissionsForRole(role: Role): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function can(
  subject: Role | { readonly role: Role } | null | undefined,
  permission: Permission,
): boolean {
  if (subject === null || subject === undefined) {
    return false;
  }
  const role = typeof subject === 'string' ? subject : subject.role;
  return hasPermission(role, permission);
}

export const ROLE_LABELS: Readonly<Record<Role, string>> = Object.freeze({
  owner: 'Owner',
  admin: 'Admin',
  operator: 'Operator',
});

export const ROLE_DESCRIPTIONS: Readonly<Record<Role, string>> = Object.freeze({
  owner: 'Full control of the workspace, including creation and closure.',
  admin: 'Runs billing, integrations, scoring and outreach. Cannot close the workspace.',
  operator: 'Day-to-day pipeline, ad accounts, cadences and dispatch. No billing or scoring changes.',
});

/** Human-readable permission labels used by the access matrix UI. */
export const PERMISSION_LABELS: Readonly<Record<Permission, string>> = Object.freeze({
  'tenant:create': 'Create workspace',
  'tenant:read': 'View workspace',
  'tenant:manage': 'Manage workspace',
  'tenant:suspend': 'Suspend workspace',
  'tenant:close': 'Close workspace',
  'billing:read': 'View billing',
  'billing:manage': 'Manage subscription',
  'discovery:read': 'View leads & campaigns',
  'discovery:manage': 'Connect ads & budgets',
  'ai:read': 'View AI scores',
  'ai:manage': 'Change scoring rules',
  'outreach:read': 'View outreach',
  'outreach:manage': 'Edit templates & cadences',
  'outreach:dispatch': 'Dispatch messages',
});
