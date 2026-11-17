import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DataErrorState } from '@/components/layout/data-error';
import { PageHeader } from '@/components/layout/page-header';
import { attempt, getServerApi } from '@/lib/api/server';
import { requireSession } from '@/lib/auth/session';
import {
  formatCurrencyFromPence,
  formatNumber,
  formatPercent,
  humanize,
} from '@/lib/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Acquisition performance',
};

const WINDOW_DAYS = 90;

export default async function PerformancePage() {
  const session = await requireSession('/dashboard/performance');
  const api = await getServerApi();

  const dashboard = await attempt(api.crm.getDashboard(session.user.tenantId, WINDOW_DAYS));

  if (!dashboard.ok) {
    return (
      <div className="space-y-4">
        <PageHeader
          eyebrow="Acquisition"
          title="Acquisition performance"
          description="Funnel, cost per lead and revenue attribution."
        />
        <DataErrorState
          error={dashboard.error}
          title="The acquisition dashboard could not load"
          description="The crm module returned an error. Check the gateway and try again."
        />
      </div>
    );
  }

  const data = dashboard.data;
  const maxFunnel = Math.max(1, ...data.funnel.map((row) => row.count));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Acquisition"
        title="Acquisition performance"
        description={`The last ${data.windowDays} days: how enquiries convert into surveys, quotations and won projects, and what each one cost.`}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Enquiries" value={formatNumber(data.totals.leads)} hint={`${data.totals.qualifiedLeads} qualified`} />
        <Stat
          label="Surveys"
          value={formatNumber(data.totals.appointments)}
          hint={`${data.totals.appointmentsCompleted} completed`}
        />
        <Stat
          label="Quotations"
          value={formatNumber(data.totals.quotations)}
          hint={`${data.totals.quotationsAccepted} accepted`}
        />
        <Stat
          label="Won revenue"
          value={formatCurrencyFromPence(data.totals.wonValueCents)}
          hint={`${data.totals.wonDeals} projects won`}
        />
        <Stat label="Conversion" value={formatPercent(data.totals.conversionRate, 1)} hint="Enquiry → won" />
        <Stat
          label="Average deal"
          value={formatCurrencyFromPence(data.totals.averageDealValueCents)}
          hint="Won projects"
        />
        <Stat
          label="Cost per lead · lifetime"
          value={
            data.totals.costPerLeadCents === null
              ? '—'
              : formatCurrencyFromPence(data.totals.costPerLeadCents)
          }
          hint={`${formatCurrencyFromPence(data.totals.totalSpendCents)} lifetime spend`}
        />
        <Stat
          label="Cost per acquisition · lifetime"
          value={
            data.totals.costPerAcquisitionCents === null
              ? '—'
              : formatCurrencyFromPence(data.totals.costPerAcquisitionCents)
          }
          hint={`${data.totals.openDeals} open · ${formatCurrencyFromPence(data.totals.pipelineValueCents)}`}
        />
      </div>

      <section className="rounded-xl border border-white/8 bg-black/20 p-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
          Pipeline funnel
        </h3>
        <div className="mt-3 space-y-2">
          {data.funnel.map((row) => (
            <div key={row.stage} className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-[11px] text-slate-400">{row.label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/6">
                <div
                  className="h-full rounded-full bg-primary/70"
                  style={{ width: `${Math.round((row.count / maxFunnel) * 100)}%` }}
                />
              </div>
              <span className="w-8 text-right text-[11px] tabular-nums text-white">{row.count}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <TableSection title="By source">
          <table className="w-full text-left text-[11px]">
            <thead className="text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Source</th>
                <th className="pb-2 text-right font-medium">Leads</th>
                <th className="pb-2 text-right font-medium">Won</th>
                <th className="pb-2 text-right font-medium">Revenue</th>
                <th className="pb-2 text-right font-medium">CPL</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {data.sources.map((row) => (
                <tr key={row.source} className="border-t border-white/6">
                  <td className="py-1.5">{humanize(row.source)}</td>
                  <td className="py-1.5 text-right tabular-nums">{row.leads}</td>
                  <td className="py-1.5 text-right tabular-nums">{row.wonDeals}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {formatCurrencyFromPence(row.wonValueCents)}
                  </td>
                  <td className="py-1.5 text-right tabular-nums">
                    {row.costPerLeadCents === null
                      ? '—'
                      : formatCurrencyFromPence(row.costPerLeadCents)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableSection>

        <TableSection title="By campaign">
          <table className="w-full text-left text-[11px]">
            <thead className="text-slate-500">
              <tr>
                <th className="pb-2 font-medium">Campaign</th>
                <th className="pb-2 text-right font-medium">Leads</th>
                <th className="pb-2 text-right font-medium">Won</th>
                <th className="pb-2 text-right font-medium">Revenue</th>
                <th className="pb-2 text-right font-medium">Spend</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {data.campaigns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-3 text-slate-500">
                    No attributed campaigns in this window.
                  </td>
                </tr>
              ) : (
                data.campaigns.map((row) => (
                  <tr key={row.key} className="border-t border-white/6">
                    <td className="max-w-[180px] truncate py-1.5">{row.name}</td>
                    <td className="py-1.5 text-right tabular-nums">{row.leads}</td>
                    <td className="py-1.5 text-right tabular-nums">{row.wonDeals}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatCurrencyFromPence(row.wonValueCents)}
                    </td>
                    <td className="py-1.5 text-right tabular-nums">
                      {formatCurrencyFromPence(row.spendCents)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </TableSection>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TableSection title="Appointments">
          <dl className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
            <Metric label="Scheduled" value={data.appointments.scheduled} />
            <Metric label="Completed" value={data.appointments.completed} />
            <Metric label="Cancelled" value={data.appointments.cancelled} />
            <Metric label="No-show" value={data.appointments.noShow} />
            <Metric label="Upcoming" value={data.appointments.upcoming} />
          </dl>
        </TableSection>
        <TableSection title="Quotations">
          <dl className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
            <Metric label="Draft" value={data.quotations.draft} />
            <Metric label="Sent" value={data.quotations.sent} />
            <Metric label="Accepted" value={data.quotations.accepted} />
            <Metric label="Declined" value={data.quotations.declined} />
            <Metric label="Expired" value={data.quotations.expired} />
            <Metric label="Accepted value" value={formatCurrencyFromPence(data.quotations.acceptedValueCents)} />
          </dl>
        </TableSection>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
}: {
  readonly label: string;
  readonly value: string;
  readonly hint: string;
}) {
  return (
    <div className="rounded-xl border border-white/8 bg-black/25 px-4 py-3">
      <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
      <p className="text-[10px] text-slate-500">{hint}</p>
    </div>
  );
}

function TableSection({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/8 bg-black/20 p-4">
      <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Metric({ label, value }: { readonly label: string; readonly value: number | string }) {
  return (
    <div className="flex items-center justify-between border-t border-white/6 py-1">
      <dt className="text-slate-500">{label}</dt>
      <dd className="tabular-nums text-white">{value}</dd>
    </div>
  );
}
