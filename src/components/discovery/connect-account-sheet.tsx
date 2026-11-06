'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Loader2, PlugZap, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { FacebookIcon } from '@/components/brand/facebook-icon';
import { Button } from '@/components/ui/button';
import { Field, FormError } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { api, ApiError } from '@/lib/api/browser';
import {
  connectAdAccountFormSchema,
  type ConnectAdAccountValues,
} from '@/lib/validation/schemas';
import { useSession } from '@/providers/session-provider';

const DEFAULT_REDIRECT_URI =
  process.env.NEXT_PUBLIC_FACEBOOK_REDIRECT_URI ??
  'https://app.loftbuild.os/integrations/facebook/callback';

export function ConnectAccountSheet({
  open,
  onOpenChange,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}) {
  const { user, can } = useSession();
  const queryClient = useQueryClient();
  const canManage = can('discovery:manage');

  const form = useForm<ConnectAdAccountValues>({
    resolver: zodResolver(connectAdAccountFormSchema),
    defaultValues: {
      code: '',
      redirectUri: DEFAULT_REDIRECT_URI,
      externalAccountId: '',
      pageId: '',
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: ConnectAdAccountValues) =>
      api.discovery.connectAdAccount(user.tenantId, {
        code: values.code,
        redirectUri: values.redirectUri,
        ...(values.externalAccountId === undefined || values.externalAccountId.length === 0
          ? {}
          : { externalAccountId: values.externalAccountId }),
        ...(values.pageId === undefined || values.pageId.length === 0
          ? {}
          : { pageId: values.pageId }),
      }),
    onSuccess: (account) => {
      void queryClient.invalidateQueries({ queryKey: ['ad-accounts', user.tenantId] });
      void queryClient.invalidateQueries({ queryKey: ['campaigns', user.tenantId] });
      toast.success('Facebook ad account connected', {
        description: `${account.accountName} · ${account.externalAccountId}`,
      });
      form.reset();
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        for (const [path, message] of Object.entries(error.fieldErrors())) {
          form.setError(path as keyof ConnectAdAccountValues, { type: 'server', message });
        }
        const field = error.problem.meta?.field;
        if (typeof field === 'string') {
          form.setError(field as keyof ConnectAdAccountValues, {
            type: 'server',
            message: error.problem.detail,
          });
        }
        toast.error('Could not connect the account', { description: error.problem.detail });
        return;
      }
      toast.error('Could not connect the account');
    },
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="max-w-[520px]">
        <SheetHeader>
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg border border-primary/25 bg-primary/12 text-primary-soft">
              <FacebookIcon className="size-4" />
            </span>
            <div>
              <SheetTitle>Connect Facebook Ads</SheetTitle>
              <SheetDescription>
                Exchange a short-lived OAuth code for a long-lived, encrypted ad-account token.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <SheetBody className="space-y-4">
          <div className="rounded-lg border border-white/8 bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-400">
            <p className="mb-1 flex items-center gap-1.5 font-medium text-slate-200">
              <KeyRound className="size-3.5 text-primary-soft" />
              How the handshake works
            </p>
            <ol className="list-inside list-decimal space-y-1 text-[10px] text-slate-500">
              <li>Facebook Login for Business returns a one-time code to your redirect URI.</li>
              <li>Paste that code here — the gateway exchanges it server-side for a long-lived token.</li>
              <li>The token is encrypted at rest with AES-256-GCM and never returned to the browser.</li>
            </ol>
          </div>

          <form
            id="connect-ad-account"
            className="space-y-3.5"
            onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
            noValidate
          >
            <Field
              label="Authorization code"
              htmlFor="fb-code"
              required
              hint="one-time"
              error={form.formState.errors.code?.message}
            >
              <Textarea
                id="fb-code"
                rows={3}
                placeholder="AQB…"
                className="font-mono text-[11px]"
                autoComplete="off"
                spellCheck={false}
                {...form.register('code')}
              />
            </Field>

            <Field
              label="Redirect URI"
              htmlFor="fb-redirect"
              required
              hint="must match Facebook exactly"
              error={form.formState.errors.redirectUri?.message}
            >
              <Input id="fb-redirect" {...form.register('redirectUri')} />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Ad account ID"
                htmlFor="fb-account"
                hint="optional"
                error={form.formState.errors.externalAccountId?.message}
              >
                <Input
                  id="fb-account"
                  placeholder="act_1234567890"
                  className="font-mono text-[11px]"
                  {...form.register('externalAccountId')}
                />
              </Field>
              <Field
                label="Page ID"
                htmlFor="fb-page"
                hint="optional"
                error={form.formState.errors.pageId?.message}
              >
                <Input
                  id="fb-page"
                  placeholder="1234567890"
                  className="font-mono text-[11px]"
                  {...form.register('pageId')}
                />
              </Field>
            </div>

            <FormError message={form.formState.errors.root?.message} />

            <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-slate-600">
              <ShieldCheck className="mt-px size-3 shrink-0 text-emerald-400/70" />
              The gateway verifies the token against the Marketing API before persisting the account.
              Revoking access here marks the account revoked and stops webhook ingestion.
            </p>
          </form>
        </SheetBody>

        <SheetFooter>
          <p className="flex items-center gap-1.5 text-[10px] text-slate-600">
            <PlugZap className="size-3" />
            Facebook Marketing API v21
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="connect-ad-account"
              size="sm"
              disabled={!canManage || mutation.isPending}
            >
              {mutation.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <FacebookIcon className="size-3.5" />
              )}
              Connect account
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
