'use client';

import { Fragment } from 'react';
import { Badge } from '@/components/ui/badge';
import type { OutboundMessage } from '@/lib/api/types';
import { formatDate, formatDateTime, formatRelativeTime, truncate } from '@/lib/format';
import { CHANNEL_META, DELIVERY_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';

function dayKey(iso: string): string {
  const date = new Date(iso);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(iso: string): string {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (dayKey(iso) === dayKey(today.toISOString())) {
    return 'Today';
  }
  if (dayKey(iso) === dayKey(yesterday.toISOString())) {
    return 'Yesterday';
  }
  return formatDate(iso);
}

function messageTimestamp(message: OutboundMessage): string {
  return message.sentAt ?? message.createdAt;
}

/**
 * Vertical multi-channel timeline. The channel mark sits on the spine so a
 * contractor can scan "SMS, email, WhatsApp" in one pass without reading a
 * single label, and the delivery state is always spelled out in words.
 */
export function ActivityTimeline({
  messages,
  leadNames,
  dense = false,
  showDayGroups = true,
  className,
}: {
  readonly messages: readonly OutboundMessage[];
  readonly leadNames?: ReadonlyMap<string, string>;
  readonly dense?: boolean;
  readonly showDayGroups?: boolean;
  readonly className?: string;
}) {
  const ordered = [...messages].sort(
    (a, b) => Date.parse(messageTimestamp(b)) - Date.parse(messageTimestamp(a)),
  );

  let lastDay = '';

  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-3 left-[13px] top-3 w-px bg-gradient-to-b from-white/12 via-white/6 to-transparent"
      />
      <ol className="relative">
        {ordered.map((message) => {
          const channel = CHANNEL_META[message.channel];
          const delivery = DELIVERY_META[message.status];
          const ChannelIcon = channel.icon;
          const DeliveryIcon = delivery.icon;
          const key = dayKey(messageTimestamp(message));
          const showDay = showDayGroups && key !== lastDay;
          lastDay = key;
          const name = leadNames?.get(message.leadId);

          return (
            <Fragment key={message.id}>
              {showDay ? (
                <li className="relative z-10 flex items-center gap-2 pb-1 pt-2 first:pt-0">
                  <span className="bg-card px-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-slate-600">
                    {dayLabel(messageTimestamp(message))}
                  </span>
                  <span className="h-px flex-1 bg-white/6" />
                </li>
              ) : null}

              <li
                className={cn(
                  'group relative z-10 flex gap-3 rounded-lg transition-colors hover:bg-white/[0.018]',
                  dense ? 'px-1 py-2' : 'px-1.5 py-2.5',
                )}
              >
                <span
                  className="mt-0.5 grid size-[27px] shrink-0 place-items-center rounded-full border bg-[#0e1118]"
                  style={{
                    color: channel.hex,
                    borderColor: `color-mix(in srgb, ${channel.hex} 34%, transparent)`,
                    backgroundColor: `color-mix(in srgb, ${channel.hex} 12%, #0e1118)`,
                    boxShadow: `0 0 0 3px #0e1118`,
                  }}
                  title={channel.label}
                >
                  <ChannelIcon className="size-3" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="max-w-[150px] truncate text-[12px] font-medium text-slate-200">
                      {name ?? message.recipient}
                    </p>
                    <Badge variant={delivery.badge} className="gap-1 text-[9px]">
                      <DeliveryIcon className="size-2.5" />
                      {delivery.label}
                    </Badge>
                    <span className="text-[9px] text-slate-600">
                      {message.sequenceId === null
                        ? 'Manual'
                        : `Step ${message.sequenceStep ?? 1}`}
                    </span>
                  </div>

                  {message.subject === null ? null : (
                    <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                      {message.subject}
                    </p>
                  )}
                  <p
                    className={cn(
                      'mt-0.5 leading-relaxed text-slate-500',
                      dense ? 'line-clamp-1 text-[10px]' : 'line-clamp-2 text-[10px]',
                    )}
                  >
                    {truncate(message.body.replace(/\s+/g, ' '), dense ? 90 : 160)}
                  </p>

                  {message.failureReason === null ? null : (
                    <p className="mt-1 rounded border border-rose-400/20 bg-rose-500/8 px-2 py-1 text-[9px] leading-relaxed text-rose-300">
                      {message.failureCode ?? 'Failed'} · {message.failureReason}
                    </p>
                  )}
                </div>

                <div className="shrink-0 pt-0.5 text-right">
                  <p
                    className="text-[9px] tabular-nums text-slate-500"
                    title={formatDateTime(messageTimestamp(message))}
                  >
                    {formatRelativeTime(messageTimestamp(message))}
                  </p>
                  <p className="mt-0.5 text-[8px] text-slate-700">
                    {channel.label}
                    {message.provider === null ? '' : ` · ${message.provider}`}
                  </p>
                </div>
              </li>
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}
