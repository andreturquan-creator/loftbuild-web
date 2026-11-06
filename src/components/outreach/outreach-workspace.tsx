'use client';

import {
  FileText,
  Mail,
  MessageSquare,
  Plus,
  Radio,
  Search,
  Send,
  Workflow,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/ui/stat-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/layout/page-header';
import {
  useActivityQuery,
  useSequencesQuery,
  useTemplatesQuery,
  queryKeys,
} from '@/hooks/queries';
import { api, ApiError } from '@/lib/api/browser';
import type { MessageTemplate, OutboundMessage, Sequence } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';
import { CHANNEL_META, TEMPLATE_STATUS_BADGE } from '@/lib/presentation';
import { cn } from '@/lib/utils';
import { useSession } from '@/providers/session-provider';
import { ActivityFeed } from './activity-feed';
import { SequenceCard, type SequenceAction } from './sequence-card';
import { SequenceEditorDialog } from './sequence-editor';
import { TemplateEditor } from './template-editor';

function isToday(value: string | null): boolean {
  if (value === null) {
    return false;
  }
  const date = new Date(value);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export function OutreachWorkspace({
  initialTemplates,
  initialSequences,
  initialMessages,
  leadNames,
}: {
  readonly initialTemplates: readonly MessageTemplate[];
  readonly initialSequences: readonly Sequence[];
  readonly initialMessages: readonly OutboundMessage[];
  readonly leadNames: Readonly<Record<string, string>>;
}) {
  const { user, can } = useSession();
  const canManage = can('outreach:manage');
  const queryClient = useQueryClient();

  const templatesQuery = useTemplatesQuery(initialTemplates);
  const sequencesQuery = useSequencesQuery(initialSequences);
  const activityQuery = useActivityQuery(initialMessages);

  const templates = templatesQuery.data ?? initialTemplates;
  const sequences = sequencesQuery.data ?? initialSequences;
  const messages = activityQuery.data ?? initialMessages;

  const leadNamesById = useMemo(
    () => new Map(Object.entries(leadNames)),
    [leadNames],
  );

  const [tab, setTab] = useState('sequences');
  const [templateSearch, setTemplateSearch] = useState('');
  const [editingTemplateId, setEditingTemplateId] = useState<string | 'new' | null>(null);
  const [sequenceDialogOpen, setSequenceDialogOpen] = useState(false);

  useEffect(() => {
    if (editingTemplateId === null && templates.length > 0) {
      setEditingTemplateId(templates[0]?.id ?? null);
    }
  }, [editingTemplateId, templates]);

  const selectedTemplate =
    editingTemplateId === null || editingTemplateId === 'new'
      ? null
      : (templates.find((template) => template.id === editingTemplateId) ?? null);

  const filteredTemplates = useMemo(() => {
    const needle = templateSearch.trim().toLowerCase();
    if (needle.length === 0) {
      return templates;
    }
    return templates.filter(
      (template) =>
        template.name.toLowerCase().includes(needle) ||
        template.code.toLowerCase().includes(needle),
    );
  }, [templates, templateSearch]);

  const statusMutation = useMutation({
    mutationFn: async (input: { sequence: Sequence; action: SequenceAction }) =>
      api.outreach.updateSequenceStatus(user.tenantId, input.sequence.id, input.action),
    onSuccess: (result, variables) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sequences(user.tenantId) });
      toast.success(`Cadence ${variables.action === 'archive' ? 'archived' : variables.action === 'pause' ? 'paused' : 'activated'}`, {
        description: `${result.sequence.name} is now ${result.sequence.status}.`,
      });
    },
    onError: (error) => {
      toast.error('Could not change the cadence', {
        description: error instanceof ApiError ? error.problem.detail : 'Unexpected error.',
      });
    },
  });

  const stats = useMemo(() => {
    const activeSequences = sequences.filter((sequence) => sequence.status === 'active').length;
    const activeTemplates = templates.filter((template) => template.status === 'active').length;
    const sentToday = messages.filter((message) => isToday(message.sentAt)).length;
    const replies = messages.filter((message) => message.status === 'replied').length;
    const failed = messages.filter((message) => message.status === 'failed').length;
    return { activeSequences, activeTemplates, sentToday, replies, failed };
  }, [sequences, templates, messages]);

  return (
    <>
      <PageHeader
        eyebrow="Outreach"
        title="Speed-to-lead outreach"
        description="Build multi-touch cadences, author channel-specific templates and watch every message move from queued to replied."
        actions={
          <>
            {canManage ? null : (
              <Badge variant="outline" className="px-2.5 py-1 text-[10px]">
                Read-only role
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingTemplateId('new');
                setTab('templates');
              }}
              disabled={!canManage}
            >
              <Plus className="size-3.5" />
              New template
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setSequenceDialogOpen(true);
                setTab('sequences');
              }}
              disabled={!canManage}
            >
              <Workflow className="size-3.5" />
              New cadence
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Active cadences"
          value={formatNumber(stats.activeSequences)}
          hint={`${sequences.length} total`}
          icon={Workflow}
        />
        <StatCard
          label="Active templates"
          value={formatNumber(stats.activeTemplates)}
          hint={`${templates.length} authored`}
          icon={FileText}
          tone="slate"
        />
        <StatCard
          label="Sent today"
          value={formatNumber(stats.sentToday)}
          hint={
            stats.failed > 0
              ? `${stats.failed} failed deliver${stats.failed === 1 ? 'y' : 'ies'}`
              : 'No failures'
          }
          icon={Send}
          tone="emerald"
        />
        <StatCard
          label="Replies"
          value={formatNumber(stats.replies)}
          hint={`${messages.length} messages in feed`}
          icon={MessageSquare}
          tone="amber"
        />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="sequences">
              <Workflow />
              Cadences
              <span className="ml-1 rounded-full bg-white/8 px-1.5 text-[9px] tabular-nums">
                {sequences.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="templates">
              <FileText />
              Templates
              <span className="ml-1 rounded-full bg-white/8 px-1.5 text-[9px] tabular-nums">
                {templates.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="activity">
              <Radio />
              Activity
              <span className="ml-1 rounded-full bg-emerald-400/15 px-1.5 text-[9px] text-emerald-300">
                live
              </span>
            </TabsTrigger>
          </TabsList>

          <p className="text-[10px] text-slate-600">
            {tab === 'activity'
              ? 'Delivery state from provider webhooks'
              : tab === 'templates'
                ? 'Validated variable vocabulary'
                : 'Ordered multi-touch sequences'}
          </p>
        </div>

        <TabsContent value="sequences">
          {sequences.length === 0 ? (
            <EmptyState
              icon={Workflow}
              title="No cadences yet"
              description="A cadence turns a captured lead into a sequence of timed touches. Start with an instant SMS, then follow up by email a few hours later."
              action={
                <Button size="sm" onClick={() => setSequenceDialogOpen(true)} disabled={!canManage}>
                  <Plus className="size-3.5" />
                  Create your first cadence
                </Button>
              }
            />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {sequences.map((sequence) => (
                <SequenceCard
                  key={sequence.id}
                  sequence={sequence}
                  templates={templates}
                  busy={statusMutation.isPending}
                  onAction={(target, action) => statusMutation.mutate({ sequence: target, action })}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="templates">
          <div className="grid gap-3 lg:grid-cols-[290px_minmax(0,1fr)]">
            <aside className="flex max-h-[720px] flex-col overflow-hidden rounded-xl border border-white/8 bg-card/50">
              <div className="border-b border-white/8 p-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
                  <Input
                    value={templateSearch}
                    onChange={(event) => setTemplateSearch(event.target.value)}
                    placeholder="Search templates…"
                    className="h-8 pl-8 text-[11px]"
                    aria-label="Search templates"
                  />
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
                {filteredTemplates.length === 0 ? (
                  <p className="px-3 py-6 text-center text-[11px] text-slate-600">
                    No templates match.
                  </p>
                ) : (
                  filteredTemplates.map((template) => {
                    const meta = CHANNEL_META[template.channel];
                    const Icon = meta.icon;
                    const active = editingTemplateId === template.id;
                    return (
                      <button
                        key={template.id}
                        type="button"
                        onClick={() => setEditingTemplateId(template.id)}
                        className={cn(
                          'mb-1 flex w-full flex-col gap-1 rounded-lg border px-2.5 py-2 text-left transition-colors',
                          active
                            ? 'border-primary/30 bg-primary/10'
                            : 'border-transparent hover:border-white/8 hover:bg-white/[0.03]',
                        )}
                      >
                        <span className="flex items-center gap-1.5">
                          <Icon className="size-3 shrink-0" style={{ color: meta.hex }} />
                          <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-200">
                            {template.name}
                          </span>
                          <Badge
                            variant={TEMPLATE_STATUS_BADGE[template.status] ?? 'muted'}
                            className="shrink-0 text-[8px]"
                          >
                            {template.status}
                          </Badge>
                        </span>
                        <span className="truncate pl-4 font-mono text-[9px] text-slate-600">
                          {template.code} · {template.variables.length} vars
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="border-t border-white/8 p-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-dashed"
                  onClick={() => setEditingTemplateId('new')}
                  disabled={!canManage}
                >
                  <Plus className="size-3.5" />
                  New template
                </Button>
              </div>
            </aside>

            <div className="min-w-0">
              {editingTemplateId === 'new' ? (
                <TemplateEditor
                  key="new"
                  template={null}
                  onSaved={(template) => setEditingTemplateId(template.id)}
                  onArchived={() => setEditingTemplateId(null)}
                />
              ) : selectedTemplate === null ? (
                <EmptyState
                  icon={Mail}
                  title="Select a template"
                  description="Choose a template from the library to edit its copy, channel and variables — or create a new one."
                  className="h-full"
                />
              ) : (
                <TemplateEditor
                  key={`${selectedTemplate.id}-${selectedTemplate.version}`}
                  template={selectedTemplate}
                  onSaved={(template) => setEditingTemplateId(template.id)}
                  onArchived={() => setEditingTemplateId(null)}
                />
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="activity">
          <ActivityFeed initialMessages={initialMessages} leadNames={leadNamesById} />
        </TabsContent>
      </Tabs>

      <SequenceEditorDialog
        open={sequenceDialogOpen}
        onOpenChange={setSequenceDialogOpen}
        templates={templates}
        onCreated={() => {
          setTab('sequences');
        }}
      />
    </>
  );
}
