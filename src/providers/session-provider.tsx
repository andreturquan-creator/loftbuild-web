'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Permission, TenantStatus } from '@/lib/api/types';
import { can } from '@/lib/auth/permissions';
import type { AuthMode } from '@/lib/auth/session';
import type { SessionUser } from '@/lib/auth/token';

export interface TenantContext {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly status: TenantStatus;
}

interface SessionContextValue {
  readonly user: SessionUser;
  readonly tenant: TenantContext | null;
  readonly authMode: AuthMode;
  readonly can: (permission: Permission) => boolean;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({
  user,
  tenant,
  authMode,
  children,
}: {
  readonly user: SessionUser;
  readonly tenant: TenantContext | null;
  readonly authMode: AuthMode;
  readonly children: ReactNode;
}) {
  const value = useMemo<SessionContextValue>(
    () => ({
      user,
      tenant,
      authMode,
      can: (permission: Permission) => can(user.role, permission),
    }),
    [user, tenant, authMode],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (context === null) {
    throw new Error('useSession must be used inside <SessionProvider>');
  }
  return context;
}

export function usePermission(permission: Permission): boolean {
  return useSession().can(permission);
}
