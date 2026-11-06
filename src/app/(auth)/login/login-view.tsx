'use client';

import { ArrowRight, ShieldCheck, Sparkles, Timer, Zap } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Logo, LogoMark } from '@/components/brand/logo';

const ERROR_COPY: Readonly<Record<string, string>> = {
  oidc_not_configured: 'Single sign-on is not configured for this deployment yet.',
  oidc_unavailable: 'The identity provider could not be reached. Try again in a moment.',
  oidc_rejected: 'The identity provider rejected the sign-in request.',
  access_denied: 'Access was denied at the identity provider.',
  invalid_state: 'The sign-in attempt expired or was tampered with. Start again.',
  invalid_claims: 'The token did not include a workspace, user and role.',
  token_exchange_failed: 'The token exchange failed. Check the client credentials and try again.',
};

export function LoginView({
  nextPath,
  error,
  expired,
  devMode,
}: {
  readonly nextPath: string;
  readonly error: string | null;
  readonly expired: boolean;
  readonly devMode: boolean;
}) {
  const signInHref = `/api/auth/login?next=${encodeURIComponent(nextPath)}`;
  const errorMessage = error === null ? null : (ERROR_COPY[error] ?? 'Sign-in failed. Please try again.');

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div className="grid-overlay pointer-events-none absolute inset-0 opacity-70" aria-hidden />
      <div
        className="pointer-events-none absolute -left-40 -top-40 size-[34rem] rounded-full bg-primary/12 blur-[120px]"
        aria-hidden
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-6 sm:px-10">
        <Logo />
        <span className="hidden items-center gap-1.5 text-[11px] text-slate-500 sm:flex">
          <ShieldCheck className="size-3.5 text-emerald-400/80" />
          OIDC · RBAC enforced at the gateway
        </span>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 pb-16 pt-6 sm:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <section className="max-w-xl">
          <Badge variant="primary" className="mb-5 gap-1.5 px-2.5 py-1">
            <Sparkles className="size-3" />
            Phase 7 · Acquisition dashboard
          </Badge>

          <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-[-0.035em] text-white sm:text-5xl">
            Every enquiry scored.
            <br />
            <span className="brand-text-gradient">Every hot lead called first.</span>
          </h1>

          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-slate-400">
            LoftBuild.os turns Facebook leads into booked surveys. The AI engine grades
            intent, outreach fires inside the speed-to-lead window, and the pipeline stays
            accountable from first touch to signed job.
          </p>

          <dl className="mt-9 grid max-w-md grid-cols-3 gap-3">
            {[
              { icon: Timer, value: '< 60s', label: 'Speed to lead' },
              { icon: Zap, value: '3 channels', label: 'Email · SMS · WA' },
              { icon: ShieldCheck, value: 'RBAC', label: 'Owner · Admin · Ops' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-white/8 bg-white/[0.025] px-3 py-3 backdrop-blur-sm"
              >
                <item.icon className="mb-2 size-4 text-primary-soft" />
                <dd className="text-sm font-semibold text-white">{item.value}</dd>
                <dt className="mt-0.5 text-[10px] uppercase tracking-[0.08em] text-slate-500">
                  {item.label}
                </dt>
              </div>
            ))}
          </dl>

          <div className="mt-10 hidden items-center gap-3 text-[11px] text-slate-600 lg:flex">
            <LogoMark className="size-4 opacity-60" />
            <span>LoftBuild.os · built on the modular monolith API gateway</span>
          </div>
        </section>

        <section className="w-full max-w-md justify-self-end">
          <div className="glass-panel-strong relative rounded-2xl p-7">
            <div className="mb-6 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
                <LogoMark className="size-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Sign in to your workspace</p>
                <p className="text-[11px] text-slate-500">
                  {devMode ? 'Development mode · no identity provider' : 'Continue with your company identity'}
                </p>
              </div>
            </div>

            {expired ? (
              <div className="mb-4 rounded-md border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                Your session expired. Sign in again to pick up where you left off.
              </div>
            ) : null}

            {errorMessage === null ? null : (
              <div
                role="alert"
                className="mb-4 rounded-md border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-[11px] leading-relaxed text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            <Button asChild size="lg" className="w-full justify-between">
              <Link href={signInHref}>
                <span>{devMode ? 'Enter development workspace' : 'Continue with SSO'}</span>
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            {devMode ? (
              <div className="mt-4 space-y-2 rounded-md border border-white/8 bg-black/25 px-3 py-3 text-[11px] leading-relaxed text-slate-500">
                <p className="font-medium text-slate-300">Development principal</p>
                <p>
                  Signs in as <span className="text-slate-300">Alex Morgan</span> (owner) against the
                  gateway tenant <code className="font-mono text-[10px] text-primary-soft">0000…0000</code>.
                  Requires <code className="font-mono text-[10px]">AUTH_MODE=disabled</code> on the API.
                </p>
              </div>
            ) : (
              <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                You will be redirected to your identity provider. LoftBuild.os never stores your
                password; tokens are held in an encrypted, httpOnly session.
              </p>
            )}

            <div className="mt-6 flex items-center justify-between border-t border-white/6 pt-4 text-[10px] text-slate-600">
              <span>© {new Date().getFullYear()} LoftBuild.os</span>
              <span className="flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                API gateway /api/v1
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
