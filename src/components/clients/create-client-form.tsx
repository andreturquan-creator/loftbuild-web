'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);
}

/**
 * Administrator "create client account" form.
 *
 * It posts to the same-origin API proxy, so the platform operator's session
 * bearer is attached by the server and never exposed to the browser. The
 * gateway creates the organisation, its owner user and the owner membership in
 * one transaction.
 */
export function CreateClientForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setBusy(true);
    try {
      const response = await fetch('/api/v1/tenants', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ name, slug, ownerName, ownerEmail }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const detail =
          typeof body === 'object' && body !== null && 'detail' in body
            ? String((body as { detail: unknown }).detail)
            : `Could not create the client account (${response.status})`;
        throw new Error(detail);
      }

      toast.success(`${name} provisioned`, {
        description: `Owner login created for ${ownerEmail}`,
      });
      setName('');
      setSlug('');
      setSlugTouched(false);
      setOwnerName('');
      setOwnerEmail('');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create the client account');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      className="rounded-xl border border-white/8 bg-black/20 p-4"
    >
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
        Create client account
      </h3>
      <p className="mt-1 text-[11px] text-slate-500">
        Creates the workspace and its first owner login in one transaction.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-[10px] text-slate-500">
          Company name
          <input
            required
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugTouched) {
                setSlug(slugify(event.target.value));
              }
            }}
            placeholder="Bright Lofts"
            className="mt-1 block h-9 w-full rounded border border-white/10 bg-black/30 px-2 text-[12px] text-white"
          />
        </label>
        <label className="text-[10px] text-slate-500">
          Workspace slug
          <input
            required
            value={slug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(slugify(event.target.value));
            }}
            placeholder="bright-lofts"
            className="mt-1 block h-9 w-full rounded border border-white/10 bg-black/30 px-2 text-[12px] text-white"
          />
        </label>
        <label className="text-[10px] text-slate-500">
          Owner name
          <input
            value={ownerName}
            onChange={(event) => setOwnerName(event.target.value)}
            placeholder="Jordan Bright"
            className="mt-1 block h-9 w-full rounded border border-white/10 bg-black/30 px-2 text-[12px] text-white"
          />
        </label>
        <label className="text-[10px] text-slate-500">
          Owner email
          <input
            required
            type="email"
            value={ownerEmail}
            onChange={(event) => setOwnerEmail(event.target.value)}
            placeholder="owner@bright-lofts.example"
            className="mt-1 block h-9 w-full rounded border border-white/10 bg-black/30 px-2 text-[12px] text-white"
          />
        </label>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[10px] text-slate-600">
          The owner signs in through the configured identity provider with this email.
        </p>
        <Button size="sm" disabled={busy}>
          {busy ? 'Creating…' : 'Create client'}
        </Button>
      </div>
    </form>
  );
}
