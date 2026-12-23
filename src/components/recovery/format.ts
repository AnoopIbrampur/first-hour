import type { Source } from '@/content/recovery';

/** `tel:` link for a number as printed, such as 1-800-633-4227 or 911. */
export function telHref(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `tel:+${digits}`;
  return `tel:${digits}`;
}

/** 2026-12-22 becomes December 22, 2026. */
export function formatChecked(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return date;
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Short source text for print: agency and website, once each. */
export function shortSources(sources: readonly Source[]): string[] {
  const out: string[] = [];
  for (const s of sources) {
    const text = `${s.agency}, ${hostOf(s.sourceUrl)}`;
    if (!out.includes(text)) out.push(text);
  }
  return out;
}

/** Host and path without protocol, such as consumer.ftc.gov/articles/gift-cards. A bare site is the host alone. */
export function addressOf(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname.replace(/\/+$/, '');
    return u.host.replace(/^www\./, '') + path;
  } catch {
    return url;
  }
}
