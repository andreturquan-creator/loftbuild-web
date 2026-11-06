'use client';

import { Inbox, Radio, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActivityQuery } from '@/hooks/queries';
import type { Channel, DeliveryState, OutboundMessage } from '@/lib/api/types';
import { CHANNEL_META, DELIVERY_META, DELIVERY_ORDER } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { ActivityTimeline } from './activity-timeline';

type StatusFilter = 'all' | DeliveryState;
type ChannelFilter = 'all' | Channel;

export function ActivityFeed({
  initialMessages,
  leadNames,
}: {
  readonly initialMessages: readonly OutboundMessage[];
  readonly leadNames?: ReadonlyMap<string, string>;
}) {
  const query = useActivityQuery(initialMessages);
  const messages = query.data ?? initialMessages;
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>('all');

  const filtered = useMemo(
    () =>
      messages.filter((message) => {
        if (statusFilter !== 'all' && message.status !== statusFilter) {
          return false;
        }
        if (channelFilter !== 'all' && message.channel !== channelFilter) {
          return false;
        }
        return true;
      }),
    [messages, statusFilter, channelFilter],
  );

  return (
    <div className="overflow-hidden rounded-xl border border-white/8 bg-card/50">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-2 animate-pulse-dot rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
          </span>
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-200">
            <Radio className="size-3 text-emerald-400" />
            Live delivery feed
          </p>
          <span className="text-[9px] text-slate-600">
            {filtered.length} message{filtered.length === 1 ? '' : 's'} · polling every 5s
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
            <SelectTrigger className="h-7 w-[118px] text-[10px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              {DELIVERY_ORDER.map((state) => (
                <SelectItem key={state} value={state}>
                  {DELIVERY_META[state].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={channelFilter} onValueChange={(value) => setChannelFilter(value as ChannelFilter)}>
            <SelectTrigger className="h-7 w-[104px] text-[10px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All channels</SelectItem>
              {(Object.keys(CHANNEL_META) as Channel[]).map((channel) => (
                <SelectItem key={channel} value={channel}>
                  {CHANNEL_META[channel].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            aria-label="Refresh activity"
          >
            <RefreshCw className={cn('size-3.5', query.isFetching && 'animate-spin')} />
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No delivery activity yet"
          description="Messages appear here the moment they are queued, then advance through sent, delivered and replied as provider webhooks arrive."
          className="m-4 border-0 bg-transparent"
        />
      ) : (
        <div className="max-h-[calc(100dvh-18rem)] overflow-y-auto px-3 py-2">
          <ActivityTimeline messages={filtered} {...(leadNames === undefined ? {} : { leadNames })} />
        </div>
      )}
    </div>
  );
}
