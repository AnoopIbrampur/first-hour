import { BRANDS, FREE_MAIL, RISKY_TLDS, SCAM_WORDS, SHORTENERS, type Brand } from './brands';
import { mapRange, type Normalized } from './normalize';
import type { Hit, LinkFinding } from './types';

/**
 * Link analysis. A link is judged only by its address, never opened. A link with no
 * warning signs is NOT called safe: the result simply has no notes for it.
 */

const MAX_LINKS = 12;
const MAX_URL = 2000;

// Top-level domains accepted for links written without "http". Kept short on purpose so
// that ordinary words and file names (report.pdf, e.g.) are not mistaken for links.
const BARE_TLDS =
  'com|net|org|info|biz|us|gov|edu|io|co|uk|ca|au|de|ru|cn|xyz|top|click|link|live|shop|online|site|store|app|dev|icu|vip|buzz|cc|tk|ml|ga|cf|gq|ws|me|ly|gl|example|cfd|sbs|rest';
const BARE_TOKEN = new RegExp(String.raw`^(?:[a-z0-9-]+\.)+(?:${BARE_TLDS})(?::\d+)?(?:[/?#].*)?$`);
const SECOND_LEVEL = new Set(['co', 'com', 'org', 'net', 'gov', 'ac', 'edu']);

interface Candidate {
  start: number;
  end: number;
  url: string;
  text?: string;
}

export interface LinkAnalysis {
  findings: LinkFinding[];
  hits: Hit[];
}

/** Skeleton: fold letters people swap for each other (1/l/i, 0/o, rn/m, vv/w). */
export function skeleton(s: string): string {
  return s
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
    .replace(/[1|!i]/g, 'l')
    .replace(/0/g, 'o')
    .replace(/5/g, 's')
    .replace(/3/g, 'e');
}

export function registrable(host: string): string {
  const labels = host.split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const sld = labels[labels.length - 2] ?? '';
  const tld = labels[labels.length - 1] ?? '';
  const take = tld.length === 2 && SECOND_LEVEL.has(sld) ? 3 : 2;
  return labels.slice(-take).join('.');
}

function findCandidates(n: Normalized): Candidate[] {
  const t = n.text;
  const found: Candidate[] = [];
  for (const m of t.matchAll(/<a\s[^>]{0,300}?href\s*=\s*["']([^"']{1,500})["'][^>]*>([^<]{0,200})<\/a>/g)) {
    found.push({ start: m.index, end: m.index + m[0].length, url: m[1] ?? '', text: m[2] ?? '' });
  }
  for (const m of t.matchAll(/\[([^\]\n]{1,200})\]\(\s*((?:https?:\/\/|www\.)?[^)\s]{1,500})\s*\)/g)) {
    found.push({ start: m.index, end: m.index + m[0].length, url: m[2] ?? '', text: m[1] ?? '' });
  }
  for (const m of t.matchAll(/(?:https?|ftp):\/\/[^\s<>"'`]{1,2000}|www\.[^\s<>"'`]{1,2000}/g)) {
    found.push({ start: m.index, end: m.index + m[0].length, url: m[0] });
  }
  // Links written without "http": look at each short word that contains a dot.
  for (const m of t.matchAll(/\S{4,300}/g)) {
    if (!m[0].includes('.') && !m[0].includes('/')) continue;
    const lead = /^[("'<[]+/.exec(m[0])?.[0].length ?? 0;
    const trimmed = m[0].slice(lead).replace(/[.,;:!?)"'>\]]+$/, '');
    if (!BARE_TOKEN.test(trimmed)) continue;
    const start = m.index + lead;
    // "name@example.com" is an email address, not a link.
    if (t[start - 1] === '@' || trimmed.includes('@')) continue;
    found.push({ start, end: start + trimmed.length, url: trimmed });
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const kept: Candidate[] = [];
  let coveredUntil = -1;
  for (const c of found) {
    if (c.start < coveredUntil) continue;
    kept.push(c);
    coveredUntil = c.end;
    if (kept.length >= MAX_LINKS) break;
  }
  return kept;
}

interface Parsed {
  host: string;
  userinfo: string;
  isIp: boolean;
}

function parseUrl(url: string): Parsed | undefined {
  const rest = url.slice(0, MAX_URL).replace(/^[a-z]+:\/\//, '');
  const authority = rest.split(/[/?#]/, 1)[0] ?? '';
  const at = authority.lastIndexOf('@');
  const userinfo = at >= 0 ? authority.slice(0, at) : '';
  let host = (at >= 0 ? authority.slice(at + 1) : authority).replace(/:\d*$/, '').replace(/\.$/, '');
  if (!host || host.length > 253) return undefined;
  host = host.replace(/^\[|\]$/g, '');
  const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || /^(?:0x[0-9a-f]+|\d{8,10})$/.test(host) || host.includes(':');
  return { host, userinfo, isIp };
}

interface Finding {
  weight: number;
  title: string;
  note: string;
}

function matchBrand(host: string): { brand: Brand; kind: 'lookalike' | 'in_domain' | 'subdomain' } | 'official' | undefined {
  for (const b of BRANDS) {
    if (b.domains.some((d) => host === d || host.endsWith('.' + d))) return 'official';
  }
  const reg = registrable(host);
  const regLabel = reg.split('.')[0] ?? '';
  const subLabels = host.slice(0, Math.max(0, host.length - reg.length)).split('.').filter(Boolean);
  for (const b of BRANDS) {
    for (const tok of b.tokens) {
      const sk = skeleton(tok);
      const segs = regLabel.split('-');
      for (const seg of segs) {
        const exact = seg === tok || (tok.length >= 6 && seg.includes(tok));
        if (exact) return { brand: b, kind: 'in_domain' };
        const look = skeleton(seg) === sk || (tok.length >= 6 && skeleton(seg).includes(sk));
        if (look) return { brand: b, kind: 'lookalike' };
      }
      for (const sub of subLabels) {
        for (const seg of sub.split('-')) {
          if (seg === tok || (tok.length >= 6 && seg.includes(tok))) return { brand: b, kind: 'subdomain' };
        }
      }
    }
  }
  return undefined;
}

function brandLabel(b: Brand): string {
  return b.id === 'usps' ? 'USPS' : b.id.charAt(0).toUpperCase() + b.id.slice(1);
}

function judgeLink(c: Candidate, parsed: Parsed, origSlice: string, brandClaims: Set<string>): Finding[] {
  const out: Finding[] = [];
  const { host } = parsed;
  const reg = registrable(host);
  const regLabel = reg.split('.')[0] ?? '';
  const tld = host.split('.').pop() ?? '';

  if (parsed.userinfo) {
    out.push({ weight: 0.65, title: 'Link hides where it really goes', note: 'The address has a name and an @ sign before the real site. The real site is the part after the @.' });
  }
  if (parsed.isIp) {
    out.push({ weight: 0.6, title: 'Link goes to a number address, not a name', note: 'An address made of numbers instead of a name is a warning sign.' });
  }
  const originalHost = origSlice.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/, 1)[0] ?? '';
  if (/[^\p{ASCII}]/u.test(originalHost)) {
    out.push({ weight: 0.65, title: 'Link uses look-alike or hidden letters', note: 'Some letters in the address are not plain English letters. This can be used to copy a known name.' });
  } else if (host.split('.').some((l) => l.startsWith('xn--'))) {
    out.push({ weight: 0.6, title: 'Link uses a disguised address', note: 'The address is written in a coded form that can copy a known name.' });
  }
  if (SHORTENERS.includes(host) || SHORTENERS.includes(reg) || /^(?:short|shrt|shorturl)$/.test(regLabel)) {
    out.push({ weight: 0.45, title: 'Link hides where it goes', note: 'This is a shortened link. You cannot see the real site before you open it.' });
  }

  const brand = matchBrand(host);
  if (brand && brand !== 'official') {
    brandClaims.add(brand.brand.id);
    const name = brandLabel(brand.brand);
    if (brand.kind === 'lookalike') {
      out.push({ weight: 0.7, title: 'Link copies a known name with swapped letters', note: `The address looks like ${name} but swaps letters or numbers. The real site is ${reg}.` });
    } else if (brand.kind === 'subdomain') {
      out.push({ weight: 0.7, title: 'Link puts a known name in front of another site', note: `${name} appears at the start of the address, but the real site is ${reg}.` });
    } else {
      out.push({ weight: 0.65, title: 'Link uses a known name on another site', note: `The address includes ${name}, but it is not ${name}'s own site. The real site is ${reg}.` });
    }
  }

  const labels = host.split('.');
  const subLabels = labels.slice(0, Math.max(0, labels.length - reg.split('.').length));
  if (subLabels.some((l) => ['com', 'net', 'org', 'gov'].includes(l))) {
    out.push({ weight: 0.6, title: 'Link pretends to be another site', note: `The address contains something like ".com" early on, but the real site is ${reg}.` });
  }
  const segs = regLabel.split('-');
  if (segs.length >= 2 && segs.some((s) => SCAM_WORDS.includes(s))) {
    out.push({ weight: 0.4, title: 'Link address has words like "secure" or "login"', note: 'Scam sites often add words like secure, verify or login to the address.' });
  }
  if (segs.length >= 4) {
    out.push({ weight: 0.3, title: 'Link address is long and hyphenated', note: 'Very long addresses with many dashes are common on fake sites.' });
  }
  if (RISKY_TLDS.includes(tld) && !SHORTENERS.includes(reg)) {
    out.push({ weight: 0.12, title: 'Link ends in a cheap, commonly misused ending', note: `Addresses ending in .${tld} are used a lot in scams. Many honest sites use them too.` });
  }

  if (c.text !== undefined) {
    const shown = /(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})/.exec(c.text);
    if (shown && shown[1] && registrable(shown[1]) !== reg) {
      out.push({ weight: 0.65, title: 'Link text shows one site but goes to another', note: `The words say ${shown[1]} but the link goes to ${reg}.` });
    }
  }
  return out;
}

const FROM_LINE = /(?:^|\n)\s*from:\s*([^\n<]{0,80})<?\s*([a-z0-9._%+-]{1,64})@([a-z0-9.-]{1,100})>?/g;

export function analyzeLinks(n: Normalized): LinkAnalysis {
  const findings: LinkFinding[] = [];
  const hits: Hit[] = [];
  const brandClaims = new Set<string>();

  for (const c of findCandidates(n)) {
    const parsed = parseUrl(c.url);
    if (!parsed || !parsed.host.includes('.') && !parsed.isIp) continue;
    const range = mapRange(n, c.start, c.end);
    if (range.end <= range.start) continue;
    const quote = n.original.slice(range.start, range.end);
    const judged = judgeLink(c, parsed, quote, brandClaims);
    findings.push({ raw: quote, host: parsed.host, notes: judged.map((f) => f.note) });
    judged.forEach((f, i) =>
      hits.push({
        id: `link_${i}_${f.title}`,
        group: 'link',
        title: f.title,
        explanation: f.note,
        quote,
        start: range.start,
        end: range.end,
        weight: f.weight,
        hard: false,
      }),
    );
  }

  // The message names a company, but the link goes somewhere else.
  if (findings.length > 0) {
    const linkRegs = findings.map((f) => registrable(f.host));
    for (const b of BRANDS) {
      if (brandClaims.has(b.id)) continue;
      const m = b.name.exec(n.text);
      if (!m) continue;
      if (linkRegs.some((r) => b.domains.includes(r))) continue;
      const range = mapRange(n, m.index, m.index + m[0].length);
      hits.push({
        id: `brand_claim_${b.id}`,
        group: 'link',
        title: 'Names a company, but the link goes somewhere else',
        explanation: `The message names ${brandLabel(b)}, but the link is not on ${brandLabel(b)}'s own site.`,
        quote: n.original.slice(range.start, range.end),
        start: range.start,
        end: range.end,
        weight: 0.5,
        hard: false,
      });
      break;
    }
  }

  // "From: Chase <chase.alerts@gmail.com>": a company name on a free email address.
  for (const m of n.text.matchAll(FROM_LINE)) {
    const display = m[1] ?? '';
    const local = m[2] ?? '';
    const domain = m[3] ?? '';
    if (!FREE_MAIL.includes(registrable(domain))) continue;
    const brand = BRANDS.find((b) => b.name.test(display) || b.tokens.some((t) => t.length >= 4 && (display + local).replace(/[^a-z]/g, '').includes(t)));
    if (!brand) continue;
    const start = m.index + m[0].indexOf('from:');
    const range = mapRange(n, start, m.index + m[0].length);
    hits.push({
      id: 'free_mail_brand',
      group: 'impersonation',
      title: 'Says it is a company but uses a free email address',
      explanation: `A free email address is a warning sign for a message that says it is from ${brandLabel(brand)}.`,
      quote: n.original.slice(range.start, range.end),
      start: range.start,
      end: range.end,
      weight: 0.6,
      hard: false,
    });
    break;
  }

  return { findings, hits };
}
