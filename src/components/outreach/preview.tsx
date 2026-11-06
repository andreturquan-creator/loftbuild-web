'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const SAMPLE_VALUES: Readonly<Record<string, string>> = {
  firstName: 'Sarah',
  fullName: 'Sarah Mitchell',
  postcode: 'SW12 8QT',
  propertyType: 'semi detached',
  warmth: 'hot',
  senderName: 'Alex at North & Co Lofts',
  score: '86',
  qualification: 'qualified',
  timeline: 'within 3 months',
  budgetBand: '40k 60k',
};

/** Replaces placeholders with representative sample data for previews. */
export function applySampleValues(text: string): string {
  return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, name: string) => SAMPLE_VALUES[name] ?? match);
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
  return tokens.filter((token) => token.length > 0).map((token, index) => {
    const key = `${keyPrefix}-${index}`;

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={key} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={key} className="rounded bg-white/8 px-1 py-0.5 font-mono text-[10px] text-primary-soft">
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={key} className="italic text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
    if (link !== null) {
      const [, label, href] = link;
      const safe = href !== undefined && /^https?:\/\//.test(href);
      return safe ? (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="text-primary-soft underline underline-offset-2"
        >
          {label}
        </a>
      ) : (
        <span key={key}>{label}</span>
      );
    }
    return <span key={key}>{token}</span>;
  });
}

/**
 * Renders the safe Markdown subset the template editor advertises.
 *
 * Deliberately not `dangerouslySetInnerHTML`: template bodies are operator
 * authored and forwarded to providers verbatim, so the preview must never turn
 * a stray tag into live markup in the dashboard origin.
 */
export function MarkdownPreview({
  text,
  className,
}: {
  readonly text: string;
  readonly className?: string;
}) {
  if (text.trim().length === 0) {
    return <p className="text-[11px] text-slate-600">Start typing to see the rendered preview…</p>;
  }

  const rendered = applySampleValues(text);
  const lines = rendered.split('\n');

  return (
    <div className={cn('space-y-1.5', className)}>
      {lines.map((line, index) => {
        const key = `line-${index}`;

        if (line.trim().length === 0) {
          return <div key={key} className="h-2" />;
        }
        if (line.startsWith('### ')) {
          return (
            <h5 key={key} className="text-[12px] font-semibold text-white">
              {inline(line.slice(4), key)}
            </h5>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h4 key={key} className="text-[13px] font-semibold text-white">
              {inline(line.slice(3), key)}
            </h4>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <h3 key={key} className="text-sm font-semibold text-white">
              {inline(line.slice(2), key)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={key} className="flex gap-1.5 text-[11px] leading-relaxed text-slate-300">
              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-primary-soft" />
              <p>{inline(line.slice(2), key)}</p>
            </div>
          );
        }
        if (line.startsWith('> ')) {
          return (
            <blockquote
              key={key}
              className="border-l-2 border-primary/40 pl-2 text-[11px] italic leading-relaxed text-slate-400"
            >
              {inline(line.slice(2), key)}
            </blockquote>
          );
        }

        return (
          <p key={key} className="text-[11px] leading-relaxed text-slate-300">
            {inline(line, key)}
          </p>
        );
      })}
    </div>
  );
}
