'use client';

import { Inbox, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useLeadMessagesQuery } from '@/hooks/queries';
import type { OutboundMessage } from '@/lib/api/types';
import { formatDateTime, formatRelativeTime, truncate } from '@/lib/format';
import { CHANNEL_META, DELIVERY_META } from '@/lib/presentation';
import { cn } from '@/lib/utils';

function MessageRow({ message }: { readonly message: OutboundMessage }) {
  const channel = CHANNEL_META[message.channel];
  const status = DELIVERY_META[message.status];
  const ChannelIcon = channel.icon;
  const StatusIcon = status.icon;

  return (
    <li className="relative flex gap-3 pl-1">
      <span
        className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border"
        style={{
          color: channel.hex,
          borderColor: `color-mix(in srgb, ${channel.hex} 30%, transparent)`,
          backgroundColor: `color-mix(in srgb, ${channel.hex} 10%, transparent)`,
        }}
      >
        <ChannelIcon className="size-3.5" />
      </span>

      <div className="min-w-0 flex-1 border-b border-white/6 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Badge variant={status.badge} className="gap-1 text-[9px]">
              <StatusIcon className="size-2.5" />
              {status.label}
            </Badge>
            {message.sequenceId === null ? (
              <span className="text-[9px] text-slate-600">Manual</span>
            ) : (
              <span className="text-[9px] text-slate-600">
                Cadence · step {message.sequenceStep ?? 1}
              </span>
            )}
          </div>
          <time
            className="shrink-0 text-[9px] text-slate-600"
            dateTime={message.createdAt}
            title={formatDateTime(message.createdAt)}
          >
            {formatRelativeTime(message.createdAt)}
          </time>
        </div>

        {message.subject === null ? null : (
          <p className="mt-1 truncate text-[11px] font-medium text-slate-200">{message.subject}</p>
        )}
        <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
          {truncate(message.body.replace(/\s+/g, ' '), 160)}
        </p>

        {message.failureReason === null ? null : (
          <p className="mt-1 rounded border border-rose-400/20 bg-rose-500/8 px-2 py-1 text-[9px] text-rose-300">
            {message.failureCode ?? 'failed'} · {message.failureReason}
          </p>
        )}
      </div>
    </li>
  );
}

export function LeadMessageList({ leadId }: { readonly leadId: string }) {
  const { data, isPending, isError } = useLeadMessagesQuery(leadId);
  const messages = data ?? [];

  if (isPending) {
    return (
      <div className="space-y-2.5">
        {[0, 1, 2].map((index) => (
          <div key={index} className="flex gap-3">
            <Skeleton className="size-7 rounded-md" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className="rounded-md border border-white/8 bg-white/[0.02] px-3 py-2 text-[11px] text-slate-500">
        Message history could not be loaded. Check the outreach module is enabled.
      </p>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-white/8 px-4 py-6 text-center">
        <Inbox className="size-4 text-slate-600" />
        <p className="text-[11px] text-slate-400">No messages yet</p>
        <p className="text-[10px] text-slate-600">The first follow-up will appear here.</p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-white/8 bg-black/15 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500">
          <MessageSquare className="size-3" />
          Delivery history
        </p>
        <span className="text-[9px] text-slate-600">{messages.length} messages</span>
      </div>
      <ul className={cn('space-y-2.5')}>
        {messages.map((message) => (
          <MessageRow key={message.id} message={message} />
        ))}
      </ul>
    </div>
  );
}
