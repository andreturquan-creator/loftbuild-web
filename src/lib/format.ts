const DATE_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto' });

export function formatCurrency(cents: number, currency = 'gbp'): string {
  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

export function formatCurrencyFromPence(cents: number | null | undefined, currency = 'gbp'): string {
  return cents === null || cents === undefined ? '—' : formatCurrency(cents, currency);
}

/** Headline money. Whole pounds, because pennies are noise in a KPI. */
export function formatCurrencyWhole(cents: number, currency = 'gbp'): string {
  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency.toUpperCase(),
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(cents / 100);
  } catch {
    return formatCurrency(cents, currency);
  }
}

export function formatCompactCurrency(cents: number, currency = 'gbp'): string {
  try {
    return new Intl.NumberFormat('en-GB', {
      style: 'currency',
      currency: currency.toUpperCase(),
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(cents / 100);
  } catch {
    return formatCurrency(cents, currency);
  }
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-GB').format(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function formatPercent(value: number, fractionDigits = 0): string {
  return `${value.toFixed(fractionDigits)}%`;
}

export function formatDate(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_FORMATTER.format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : DATE_TIME_FORMATTER.format(date);
}

export function formatRelativeTime(value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  const diffSeconds = (date.getTime() - Date.now()) / 1000;
  const absolute = Math.abs(diffSeconds);

  if (absolute < 45) {
    return 'just now';
  }
  if (absolute < 3_600) {
    return RELATIVE_FORMATTER.format(Math.round(diffSeconds / 60), 'minute');
  }
  if (absolute < 86_400) {
    return RELATIVE_FORMATTER.format(Math.round(diffSeconds / 3_600), 'hour');
  }
  if (absolute < 604_800) {
    return RELATIVE_FORMATTER.format(Math.round(diffSeconds / 86_400), 'day');
  }
  return DATE_FORMATTER.format(date);
}

/** 480 → "08:00" in the given IANA zone (defaults to the runtime zone). */
export function formatMinuteOfDay(minute: number, timeZone?: string): string {
  const hours = Math.floor(minute / 60) % 24;
  const minutes = minute % 60;
  const base = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  return timeZone === undefined ? base : `${base} ${timeZone}`;
}

export function formatDelay(minutes: number): string {
  if (minutes <= 0) {
    return 'Immediately';
  }
  if (minutes < 60) {
    return `${minutes} min later`;
  }
  if (minutes < 1_440) {
    const hours = Math.round(minutes / 60);
    return `${hours} hr${hours === 1 ? '' : 's'} later`;
  }
  const days = Math.round(minutes / 1_440);
  return `${days} day${days === 1 ? '' : 's'} later`;
}

/** Compact duration for a whole cadence, e.g. 1470 → "1d 30m". */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) {
    return 'Immediate';
  }
  const days = Math.floor(minutes / 1_440);
  const hours = Math.floor((minutes % 1_440) / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (days > 0) {
    parts.push(`${days}d`);
  }
  if (hours > 0) {
    parts.push(`${hours}h`);
  }
  if (mins > 0) {
    parts.push(`${mins}m`);
  }
  return parts.join(' ');
}

/**
 * Human duration for response and waiting times. Minutes are the storage unit
 * throughout the dashboard; sub-minute values are called out because the
 * speed-to-lead target makes the first 60 seconds matter.
 */
export function formatResponseMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) {
    return '—';
  }
  if (minutes < 1) {
    return '<1 min';
  }
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  if (minutes < 1_440) {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
  }
  const days = Math.floor(minutes / 1_440);
  const hours = Math.round((minutes % 1_440) / 60);
  return hours === 0 ? `${days}d` : `${days}d ${hours}h`;
}

export function humanize(value: string): string {
  const spaced = value.replace(/[_-]+/g, ' ').trim();
  return spaced.length === 0 ? '' : spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'LB';
  }
  const first = parts[0]?.charAt(0) ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

export function truncate(value: string, length: number): string {
  return value.length <= length ? value : `${value.slice(0, length - 1)}…`;
}
