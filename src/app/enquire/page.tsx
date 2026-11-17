import type { Metadata } from 'next';
import Link from 'next/link';
import { EnquiryForm } from '@/components/marketing/enquiry-form';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Get a loft conversion quote',
  description:
    'Tell a local loft-conversion specialist about your project and receive a no-obligation quotation.',
};

function gatewayBaseUrl(): string {
  const origin = (process.env.API_BASE_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
  const prefix = process.env.API_PREFIX ?? '/api/v1';
  return `${origin}${prefix.startsWith('/') ? prefix : `/${prefix}`}`;
}

async function loadClientName(): Promise<string> {
  const tenantSlug = process.env.PUBLIC_INTAKE_TENANT_SLUG ?? 'acme-lofts';
  try {
    const response = await fetch(
      `${gatewayBaseUrl()}/discovery/public/clients/${encodeURIComponent(tenantSlug)}`,
      { cache: 'no-store', signal: AbortSignal.timeout(2_500) },
    );
    if (!response.ok) {
      return 'your local loft specialist';
    }
    const body: unknown = await response.json();
    if (
      typeof body === 'object' &&
      body !== null &&
      'client' in body &&
      typeof (body as { client: unknown }).client === 'object' &&
      (body as { client: { name?: unknown } }).client !== null
    ) {
      const name = (body as { client: { name?: unknown } }).client.name;
      if (typeof name === 'string' && name.length > 0) {
        return name;
      }
    }
    return 'your local loft specialist';
  } catch {
    return 'your local loft specialist';
  }
}

export default async function EnquirePage({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly campaign?: string }>;
}) {
  const params = await searchParams;
  const campaignKey = params.campaign ?? '';
  const clientName = await loadClientName();

  return (
    <main className="min-h-screen bg-[#090A0F] px-4 py-10 text-slate-200">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-6 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold tracking-tight text-white">
            LoftBuild<span className="text-primary-soft">.os</span>
          </Link>
          <span className="text-[10px] uppercase tracking-[0.12em] text-slate-500">
            Loft conversion enquiry
          </span>
        </header>

        <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-6 shadow-2xl sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-soft">
            {clientName}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            Get a no-obligation loft conversion quote
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-slate-400">
            Tell us about your property and the conversion you have in mind. A specialist will
            review your details and come back to you with next steps and a survey.
          </p>

          <div className="mt-6">
            <EnquiryForm clientName={clientName} campaignKey={campaignKey} />
          </div>
        </div>

        <p className="mt-4 text-center text-[10px] text-slate-600">
          Your enquiry is stored against {clientName} only. Consent is recorded with the version you
          accepted, and data is retained for a limited period.
        </p>
      </div>
    </main>
  );
}
