'use client';

import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  Copy,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Ruler,
  Send,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScoreBreakdownBars, ScoreRing } from '@/components/ui/score';
import { WarmthBadge } from '@/components/ui/warmth-badge';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { Lead, LeadEvaluation } from '@/lib/api/types';
import {
  formatCurrencyFromPence,
  formatDateTime,
  formatRelativeTime,
} from '@/lib/format';
import {
  detectLoftStyle,
  LEAD_STATUS_META,
  leadDisplayName,
  propertyTypeLabel,
  QUALIFICATION_META,
  SOURCE_META,
  timelineLabel,
  WARMTH_META,
} from '@/lib/presentation';
import { useSession } from '@/providers/session-provider';
import { LeadMessageList } from './lead-message-list';
import { OutreachComposer } from './outreach-composer';

function Section({
  title,
  icon,
  action,
  children,
}: {
  readonly title: string;
  readonly icon: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
          {icon}
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function CopyButton({ value, label }: { readonly value: string; readonly label: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={(event) => {
        event.stopPropagation();
        void navigator.clipboard
          .writeText(value)
          .then(() => {
            setCopied(true);
            toast.success(`${label} copied`);
            window.setTimeout(() => setCopied(false), 1_500);
          })
          .catch(() => toast.error(`Could not copy the ${label.toLowerCase()}`));
      }}
      className="rounded p-1 text-slate-600 transition-colors hover:bg-white/6 hover:text-slate-300"
    >
      {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
    </button>
  );
}

function DetailRow({
  icon,
  label,
  children,
  copy,
}: {
  readonly icon: ReactNode;
  readonly label: string;
  readonly children: ReactNode;
  readonly copy?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/6 py-2 last:border-0">
      <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-slate-500">
        {icon}
        {label}
      </span>
      <span className="flex min-w-0 items-center gap-1 text-[12px] text-slate-200">
        <span className="truncate">{children}</span>
        {copy === undefined ? null : <CopyButton value={copy} label={label} />}
      </span>
    </div>
  );
}

export function LeadDetailSheet({
  lead,
  evaluation,
  campaignName,
  open,
  onOpenChange,
}: {
  readonly lead: Lead | null;
  readonly evaluation: LeadEvaluation | undefined;
  readonly campaignName: string | undefined;
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { can } = useSession();
  const canOutreach = can('outreach:manage');

  if (lead === null) {
    return <Sheet open={false} onOpenChange={onOpenChange} />;
  }

  const warmth = WARMTH_META[evaluation?.warmth ?? lead.warmth];
  const status = LEAD_STATUS_META[lead.status];
  const source = SOURCE_META[lead.source];
  const SourceIcon = source.icon;
  const loftStyle = detectLoftStyle(lead.message);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-w-[560px]">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-full border text-[12px] font-semibold"
              style={{
                color: warmth.hex,
                borderColor: `color-mix(in srgb, ${warmth.hex} 34%, transparent)`,
                backgroundColor: `color-mix(in srgb, ${warmth.hex} 12%, transparent)`,
              }}
            >
              {lead.fullName === null
                ? <User className="size-4" />
                : leadDisplayName(lead)
                    .split(' ')
                    .map((part) => part.charAt(0))
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
            </span>
            <div className="min-w-0">
              <SheetTitle className="truncate text-[17px]">{leadDisplayName(lead)}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-1.5">
                <SourceIcon className="size-3" />
                {source.label}
                <span className="text-slate-700">·</span>
                Captured {formatRelativeTime(lead.capturedAt)}
              </SheetDescription>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <WarmthBadge warmth={evaluation?.warmth ?? lead.warmth} size="sm" />
            <Badge variant={status.badge}>{status.label}</Badge>
            {evaluation === undefined ? null : (
              <Badge variant={QUALIFICATION_META[evaluation.qualification].badge}>
                {QUALIFICATION_META[evaluation.qualification].label}
              </Badge>
            )}
            <span className="font-mono text-[9px] text-slate-600">{lead.id.slice(0, 8)}</span>
          </div>
        </SheetHeader>

        <SheetBody className="space-y-6">
          <Section title="Contact & enquiry" icon={<User className="size-3" />}>
            <div className="rounded-lg border border-white/8 bg-white/[0.02] px-3 py-1">
              {lead.email === null ? null : (
                <DetailRow icon={<Mail className="size-3" />} label="Email" copy={lead.email}>
                  {lead.email}
                </DetailRow>
              )}
              {lead.phone === null ? null : (
                <DetailRow icon={<Phone className="size-3" />} label="Phone" copy={lead.phone}>
                  {lead.phone}
                </DetailRow>
              )}
              <DetailRow icon={<MapPin className="size-3" />} label="Postcode">
                {lead.postcode ?? '—'}
              </DetailRow>
              <DetailRow icon={<Building2 className="size-3" />} label="Property">
                {propertyTypeLabel(lead.propertyType)}
              </DetailRow>
              {loftStyle === null ? null : (
                <DetailRow icon={<Ruler className="size-3" />} label="Loft style">
                  {loftStyle}
                </DetailRow>
              )}
              {campaignName === undefined ? null : (
                <DetailRow icon={<Sparkles className="size-3" />} label="Campaign">
                  {campaignName}
                </DetailRow>
              )}
            </div>

            {lead.message === null ? null : (
              <blockquote className="rounded-lg border border-white/8 bg-black/20 px-3 py-2.5 text-[11px] leading-relaxed text-slate-300">
                <span className="mb-1 flex items-center gap-1 text-[9px] uppercase tracking-[0.1em] text-slate-600">
                  <MessageSquare className="size-2.5" />
                  Lead message
                </span>
                {lead.message}
              </blockquote>
            )}

            <p className="text-[9px] leading-relaxed text-slate-600">
              Stage is read-only in this release: the gateway exposes lead reads and outreach, not
              stage transitions. Status is managed by the pipeline service.
            </p>
          </Section>

          <Section
            title="AI warmth assessment"
            icon={<Sparkles className="size-3" />}
            action={
              evaluation === undefined ? null : (
                <span className="font-mono text-[9px] text-slate-600">
                  {evaluation.rubricVersion} · v{evaluation.configurationVersion}
                </span>
              )
            }
          >
            {evaluation === undefined ? (
              <div className="rounded-lg border border-dashed border-white/8 bg-white/[0.015] px-4 py-5 text-center">
                <p className="text-[11px] text-slate-400">No AI evaluation linked yet</p>
                <p className="mt-1 text-[10px] leading-relaxed text-slate-600">
                  The scoring engine runs when a lead is ingested or re-scored. This lead&apos;s
                  form-derived warmth is <span className="text-slate-300">{warmth.label}</span>.
                </p>
              </div>
            ) : (
              <div className="space-y-4 rounded-lg border border-white/8 bg-white/[0.02] p-4">
                <div className="flex items-start gap-4">
                  <ScoreRing score={evaluation.score} warmth={evaluation.warmth} size={72} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <WarmthBadge warmth={evaluation.warmth} size="sm" />
                      <Badge variant={QUALIFICATION_META[evaluation.qualification].badge}>
                        {QUALIFICATION_META[evaluation.qualification].label}
                      </Badge>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
                      {evaluation.confidence}% criteria confidence · evaluated{' '}
                      {formatRelativeTime(evaluation.evaluatedAt)}
                    </p>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/6">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary-deep to-primary-soft"
                        style={{ width: `${evaluation.confidence}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 border-y border-white/6 py-2.5">
                  <div>
                    <p className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Property</p>
                    <p className="mt-0.5 text-[11px] text-slate-200">
                      {propertyTypeLabel(evaluation.propertyType)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Timeline</p>
                    <p className="mt-0.5 text-[11px] text-slate-200">
                      {timelineLabel(evaluation.timeline)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[8px] uppercase tracking-[0.08em] text-slate-600">Budget</p>
                    <p className="mt-0.5 text-[11px] text-slate-200">
                      {formatCurrencyFromPence(evaluation.budgetCents)}
                    </p>
                  </div>
                </div>

                <ScoreBreakdownBars breakdown={evaluation.breakdown} />

                <div>
                  <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                    Why this score
                  </p>
                  <p className="text-[11px] leading-relaxed text-slate-400">{evaluation.rationale}</p>
                  <p className="mt-1.5 text-[9px] text-slate-600">
                    Rationale is generated from rubric weights and contains no personal data.
                  </p>
                </div>
              </div>
            )}
          </Section>

          <Section title="Speed-to-lead outreach" icon={<Send className="size-3" />}>
            {canOutreach ? (
              <div className="rounded-lg border border-white/8 bg-white/[0.02] p-4">
                <OutreachComposer lead={lead} />
              </div>
            ) : (
              <p className="rounded-md border border-white/8 bg-white/[0.02] px-3 py-2 text-[11px] text-slate-500">
                Your role can view outreach but not send messages.
              </p>
            )}
          </Section>

          <Section
            title="Activity"
            icon={<CalendarClock className="size-3" />}
            action={
              <Link
                href="/dashboard/outreach"
                className="flex items-center gap-1 text-[10px] text-primary-soft hover:underline"
              >
                Outreach desk
                <ArrowUpRight className="size-3" />
              </Link>
            }
          >
            <LeadMessageList leadId={lead.id} />
          </Section>
        </SheetBody>

        <SheetFooter>
          <div className="flex items-center gap-1.5 text-[10px] text-slate-600">
            <Wallet className="size-3" />
            {evaluation?.budgetCents === null || evaluation?.budgetCents === undefined
              ? 'No budget captured'
              : `${formatCurrencyFromPence(evaluation.budgetCents)} stated budget`}
            <span className="text-slate-700">·</span>
            <CalendarClock className="size-3" />
            {formatDateTime(lead.capturedAt)}
          </div>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
