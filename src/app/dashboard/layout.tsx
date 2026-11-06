import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { attempt, getServerApi } from '@/lib/api/server';
import { getAuthMode, requireSession } from '@/lib/auth/session';
import { SessionProvider, type TenantContext } from '@/providers/session-provider';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { readonly children: ReactNode }) {
  const headerStore = await headers();
  const requestedPath = headerStore.get('x-loftbuild-path') ?? '/dashboard';
  const session = await requireSession(requestedPath);

  const api = await getServerApi();
  const tenantResult = await attempt(api.tenant.get(session.user.tenantId));

  const tenant: TenantContext | null = tenantResult.ok
    ? {
        id: tenantResult.data.id,
        name: tenantResult.data.name,
        slug: tenantResult.data.slug,
        status: tenantResult.data.status,
      }
    : null;

  return (
    <SessionProvider user={session.user} tenant={tenant} authMode={getAuthMode()}>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
