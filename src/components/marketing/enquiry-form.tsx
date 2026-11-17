'use client';

import { CheckCircle2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { LOFT_TYPES, TIMELINES } from '@/lib/api/types';
import { humanize } from '@/lib/format';

const CONSENT_VERSION = '2026-11';

const PROPERTY_TYPES = [
  'detached',
  'semi_detached',
  'terraced',
  'bungalow',
  'flat',
  'other',
] as const;

interface EnquiryFormProps {
  readonly clientName: string;
  readonly campaignKey: string;
}

interface EnquiryResponse {
  readonly leadId?: string;
  readonly reference?: string;
  readonly detail?: string;
}

/**
 * Public homeowner enquiry form.
 *
 * Consent is a required checkbox and its version is stored with the lead. The
 * `website` field is a honeypot: it is visually hidden and must stay empty.
 */
export function EnquiryForm({ clientName, campaignKey }: EnquiryFormProps) {
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `enq-${Date.now()}`,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [postcode, setPostcode] = useState('');
  const [propertyType, setPropertyType] = useState<string>('semi_detached');
  const [loftType, setLoftType] = useState<string>('dormer');
  const [bedrooms, setBedrooms] = useState('3');
  const [timeline, setTimeline] = useState<string>('within_3_months');
  const [budget, setBudget] = useState('45000');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [website, setWebsite] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    if (!consent) {
      setError('Please confirm you are happy for us to store and respond to your enquiry.');
      return;
    }

    const pounds = Number(budget);
    setBusy(true);
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
          'idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({
          ...(campaignKey.trim().length === 0 ? {} : { campaignKey: campaignKey.trim() }),
          formKey: 'website-enquiry',
          fullName,
          ...(email.trim().length === 0 ? {} : { email: email.trim() }),
          ...(phone.trim().length === 0 ? {} : { phone: phone.trim() }),
          ...(postcode.trim().length === 0 ? {} : { postcode: postcode.trim() }),
          propertyType,
          loftType,
          ...(bedrooms.trim().length === 0 ? {} : { bedrooms: Number(bedrooms) }),
          timeline,
          ...(Number.isFinite(pounds) && pounds > 0
            ? { budgetCents: Math.round(pounds * 100) }
            : {}),
          ...(message.trim().length === 0 ? {} : { message: message.trim() }),
          consent: true,
          consentVersion: CONSENT_VERSION,
          marketingOptIn,
          website,
          utm: {
            source: 'website',
            medium: 'organic',
            ...(campaignKey.trim().length === 0 ? {} : { campaign: campaignKey.trim() }),
          },
          landingPage:
            typeof window === 'undefined' ? undefined : window.location.href.slice(0, 2048),
        }),
      });

      const body: EnquiryResponse = (await response.json().catch(() => ({}))) as EnquiryResponse;
      if (!response.ok) {
        throw new Error(body.detail ?? `The enquiry could not be sent (${response.status})`);
      }
      setReference(body.reference ?? body.leadId ?? 'received');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The enquiry could not be sent');
    } finally {
      setBusy(false);
    }
  }

  if (reference !== null) {
    return (
      <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/5 p-8 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald-400" />
        <h2 className="mt-3 text-xl font-semibold text-white">Thank you — your enquiry is in</h2>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-slate-400">
          {clientName} has received your details and will be in touch shortly. Your reference is{' '}
          <span className="font-mono text-slate-200">{reference}</span>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Your name">
          <input
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={inputClass}
            placeholder="Sam Taylor"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
            placeholder="sam@example.com"
          />
        </Field>
        <Field label="Phone">
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className={inputClass}
            placeholder="07700 900123"
          />
        </Field>
        <Field label="Postcode">
          <input
            required
            value={postcode}
            onChange={(event) => setPostcode(event.target.value)}
            className={inputClass}
            placeholder="SW1A 1AA"
          />
        </Field>
        <Field label="Property type">
          <select
            value={propertyType}
            onChange={(event) => setPropertyType(event.target.value)}
            className={inputClass}
          >
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {humanize(type)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Loft conversion">
          <select
            value={loftType}
            onChange={(event) => setLoftType(event.target.value)}
            className={inputClass}
          >
            {LOFT_TYPES.map((type) => (
              <option key={type} value={type}>
                {humanize(type)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Bedrooms">
          <input
            type="number"
            min="1"
            max="20"
            value={bedrooms}
            onChange={(event) => setBedrooms(event.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label="Timescale">
          <select
            value={timeline}
            onChange={(event) => setTimeline(event.target.value)}
            className={inputClass}
          >
            {TIMELINES.map((option) => (
              <option key={option} value={option}>
                {humanize(option)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Approximate budget (£)">
          <input
            type="number"
            min="0"
            step="1000"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Tell us about the project">
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          className={`${inputClass} h-auto py-2`}
          placeholder="We would like a dormer with two rooflights and an ensuite…"
        />
      </Field>

      {/* Honeypot: hidden from people, irresistible to bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>

      <label className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-0.5"
        />
        <span>
          I agree that {clientName} may store these details and contact me about my loft
          conversion enquiry. This is required to submit the form.
        </span>
      </label>

      <label className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
        <input
          type="checkbox"
          checked={marketingOptIn}
          onChange={(event) => setMarketingOptIn(event.target.checked)}
          className="mt-0.5"
        />
        <span>I am also happy to receive occasional updates and offers. (Optional.)</span>
      </label>

      {error === null ? null : (
        <p className="rounded-lg border border-rose-400/25 bg-rose-400/8 px-3 py-2 text-[12px] text-rose-200">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] text-slate-600">
          We only use your details to respond to this enquiry. Consent version {CONSENT_VERSION}.
        </p>
        <Button size="lg" disabled={busy}>
          {busy ? 'Sending…' : 'Request my quote'}
        </Button>
      </div>
    </form>
  );
}

const inputClass =
  'mt-1 block h-10 w-full rounded-lg border border-white/10 bg-black/30 px-3 text-[13px] text-white outline-none transition-colors focus:border-primary/55 focus:ring-2 focus:ring-primary/20';

function Field({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <label className="block text-[10px] font-medium uppercase tracking-[0.08em] text-slate-500">
      {label}
      {children}
    </label>
  );
}
