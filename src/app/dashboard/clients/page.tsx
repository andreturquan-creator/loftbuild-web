import type { Metadata } from 'next';
import { CreateClientForm } from '@/components/clients/create-client-form';
import { DataErrorState } from '@/components/layout/data-error';
import { PageHeader } from '@/components/layout/page-header';
import { attempt, getServerApi } from '@/lib/api/server';
import { can } from '@/lib/auth/permissions';
import { requireSession } from '@/lib/auth/session';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Client accounts',
};

export default async function ClientsPage() {
  const session = await requireSession('/dashboard/clients');

  if (!can(session.user.role, 'tenant:list')) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Platform"
          title="Client accounts"
          description="Provision a loft-specialist workspace and its first owner login."
        />
        <div className="rounded-xl border border-white/8 bg-black/20 p-6 text-[13px] text-slate-400">
          This area is reserved for platform administrators. Your role can operate a workspace but
          cannot provision or enumerate the client book.
        </div>
      </div>
    );
  }

  const api = await getServerApi();
  const tenants = await attempt(api.tenant.list(200));

  if (!tenants.ok) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Platform"
          title="Client accounts"
          description="Provision a loft-specialist workspace and its first owner login."
        />
        <DataErrorState
          error={tenants.error}
          title="The client book could not load"
          description="The tenant module returned an error. Check the gateway and refresh this page."
        />
      </div>
    );
  }

  const active = tenants.data.tenants.filter((tenant) => tenant.status === 'active').length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform"
        title="Client accounts"
        description="Each client gets an isolated workspace, its own leads, CRM pipeline and reporting. Provisioning creates the owner login atomically."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Metric label="Clients" value={String(tenants.data.tenants.length)} />
        <Metric label="Active" value={String(active)} />
        <Metric
          label="Suspended"
          value={String(
            tenants.data.tenants.filter((tenant) => tenant.status === 'suspended').length,
          )}
        />
      </div>

      <CreateClientForm />

      <section className="rounded-xl border border-white/8 bg-black/20 p-4">
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
          Client book
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead className="text-[10px] uppercase tracking-[0.08em] text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Client</th>
                <th className="pb-2 font-medium">Slug</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {tenants.data.tenants.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-slate-500">
                    No client accounts yet.
                  </td>
                </tr>
              ) : (
                tenants.data.tenants.map((tenant) => (
                  <tr key={tenant.id} className="border-t border-white/6">
                    <td className="py-2 text-white">{tenant.name}</td>
                    <td className="py-2 font-mono text-[11px] text-slate-400">{tenant.slug}</td>
                    <td className="py-2">
                      <span
                        className={
                          tenant.status === 'active'
                            ? 'rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300'
                            : 'rounded-full bg-rose-400/10 px-2 py-0.5 text-[10px] text-rose-300'
                        }
                      >
                        {tenant.status}
                      </span>
                    </td>
                    <td className="py-2 text-slate-500">{formatDate(tenant.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <div className="rounded-xl border border-white/8 bg-black/25 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
