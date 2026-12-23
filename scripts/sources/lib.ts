import { createHash } from 'node:crypto';
import type { RecoveryStep, Source } from '../../src/content/recovery/types';

/** Hosts whose pages cannot be read by a plain visit. We still visit them, but never report them. */
export const BY_HAND: Record<string, string> = {
  'reportfraud.ftc.gov': 'This page is built inside the browser, so an automatic visit sees nothing.',
  'www.identitytheft.gov': 'This page is built inside the browser, so an automatic visit sees nothing.',
};

export const STALE_DAYS = 90;
const MIN_PAGE_CHARS = 200;
const MIN_PASSAGE_CHARS = 25;
const MAX_ADDED_SHOWN = 5;
const MAX_SHOWN_CHARS = 160;
const FINGERPRINT_MARK = 'sources-fingerprint';

// ---------------------------------------------------------------- Content

export interface ExpectedPhone {
  key: string;
  label: string;
  display: string;
}
export interface ExpectedPage {
  url: string;
  kind: 'source' | 'contact';
}
export interface Expected {
  pages: ExpectedPage[];
  phones: ExpectedPhone[];
  checkedOn: { url: string; date: string }[];
}

export function phoneKey(text: string): string {
  return text.replace(/\D/g, '').slice(-10);
}

export function collectExpected(sources: Source[], steps: RecoveryStep[]): Expected {
  const pages = new Map<string, ExpectedPage>();
  const phones = new Map<string, ExpectedPhone>();
  const checkedOn = new Map<string, string>();
  for (const s of sources) {
    pages.set(s.sourceUrl, { url: s.sourceUrl, kind: 'source' });
    checkedOn.set(s.sourceUrl, s.checkedOn);
  }
  for (const step of steps) {
    for (const c of step.contacts ?? []) {
      if (c.url && !pages.has(c.url)) pages.set(c.url, { url: c.url, kind: 'contact' });
      if (c.phone && c.phone !== '911') {
        const key = phoneKey(c.phone);
        if (!phones.has(key)) phones.set(key, { key, label: c.label, display: c.phone });
      }
    }
  }
  return {
    pages: [...pages.values()],
    phones: [...phones.values()],
    checkedOn: [...checkedOn].map(([url, date]) => ({ url, date })),
  };
}

// ---------------------------------------------------------------- Reading a page

export function normalizeText(text: string): string {
  return text
    .replace(/[\u00a0\u2007\u202f]/g, ' ')
    .replace(/[\u2018\u2019\u201b]/g, "'")
    .replace(/[\u201c\u201d\u201f]/g, '"')
    .replace(/[\u2010\u2011\u2012\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashPassage(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 10);
}

const PHONE_PATTERN = /(?<!\d)(?:\+?1[\s.-]?)?\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})(?!\d)/g;

/** Ten-digit keys of phone numbers in the text. A number inside a longer run of digits is not one. */
export function phonesInText(text: string): string[] {
  const found = new Set<string>();
  for (const m of normalizeText(text).matchAll(PHONE_PATTERN)) found.add(`${m[1]}${m[2]}${m[3]}`);
  return [...found];
}

export function phoneFromTelHref(href: string): string | null {
  const digits = href.replace(/^tel:/i, '').replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  return null;
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'NAV', 'ASIDE', 'FOOTER', 'FORM', 'TEMPLATE']);
const BLOCK = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'LI', 'TD', 'TH', 'DT', 'DD',
  'BLOCKQUOTE', 'FIGCAPTION', 'SUMMARY', 'PRE', 'DIV', 'SECTION', 'ARTICLE', 'CAPTION',
]);

export interface Passage {
  text: string;
  hash: string;
}
export interface Analysis {
  passages: Passage[];
  /** Keys from `wanted` that are on the page, from its text and its tel: links. */
  phones: string[];
  textLength: number;
}

/** Every piece of text is counted once, under its nearest block element. */
export function analyseDocument(doc: Document, wanted: string[]): Analysis {
  const texts: string[] = [];
  const hrefPhones = new Set<string>();

  const walk = (node: Node, parts: string[]): void => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        parts.push(child.textContent ?? '');
      } else if (child.nodeType === 1) {
        const el = child as Element;
        const tag = el.tagName.toUpperCase();
        if (SKIP.has(tag)) continue;
        if (tag === 'BR') parts.push(' ');
        if (tag === 'A') {
          const href = el.getAttribute('href') ?? '';
          const phone = /^tel:/i.test(href.trim()) ? phoneFromTelHref(href.trim()) : null;
          if (phone) hrefPhones.add(phone);
        }
        if (BLOCK.has(tag)) {
          const own: string[] = [];
          walk(el, own);
          texts.push(own.join(' '));
          parts.push(' ');
        } else {
          walk(el, parts);
        }
      }
    }
  };

  const root = doc.querySelector('main') ?? doc.body;
  const loose: string[] = [];
  if (root) walk(root, loose);
  texts.push(loose.join(' '));

  const seen = new Set<string>();
  const passages: Passage[] = [];
  const phones = new Set(hrefPhones);
  for (const raw of texts) {
    const text = normalizeText(raw);
    const hasPhone = phonesInText(text).length > 0;
    for (const key of phonesInText(text)) phones.add(key);
    if (text.length < MIN_PASSAGE_CHARS && !hasPhone) continue;
    if (!text) continue;
    const hash = hashPassage(text);
    if (seen.has(hash)) continue;
    seen.add(hash);
    passages.push({ text, hash });
  }
  return {
    passages,
    phones: wanted.filter((k) => phones.has(k)),
    textLength: passages.reduce((n, p) => n + p.text.length, 0),
  };
}

// ---------------------------------------------------------------- Visiting

export interface Fetched {
  url: string;
  status?: number;
  /** A short code such as ETIMEDOUT. Never a message from the page. */
  error?: string;
  finalUrl?: string;
  contentType?: string;
}

export interface PageResult {
  url: string;
  status?: number;
  error?: string;
  finalUrl?: string;
  readable: boolean;
  gone: boolean;
  reason?: string;
  passages: Passage[];
  phones: string[];
}

const BOT_CHECK = /captcha|are you a (?:robot|human)|verify you are (?:a )?human|checking your browser|access denied|unusual traffic/i;

export function evaluateFetch(f: Fetched, doc: Document | null, wanted: string[]): PageResult {
  const base = { url: f.url, status: f.status, error: f.error, finalUrl: f.finalUrl, passages: [], phones: [] };
  const no = (reason: string, gone = false): PageResult => ({ ...base, readable: false, gone, reason });
  if (f.error) return no(`error ${f.error}`);
  if (f.status === 404 || f.status === 410) return no(`status ${f.status}`, true);
  if (f.status === undefined || f.status < 200 || f.status > 299) return no(`status ${f.status}`);
  if (f.contentType && !/html|xml/i.test(f.contentType)) return no('not a web page');
  if (!doc) return no('no page text');
  const a = analyseDocument(doc, wanted);
  if (a.textLength < MIN_PAGE_CHARS) {
    const looksBlocked = BOT_CHECK.test(a.passages.map((p) => p.text).join(' '));
    return no(looksBlocked ? 'a bot check page' : `only ${a.textLength} characters of text`);
  }
  if (BOT_CHECK.test(doc.title) && a.textLength < 1500) return no('a bot check page');
  return { ...base, readable: true, gone: false, passages: a.passages, phones: a.phones };
}

// ---------------------------------------------------------------- Baseline

export interface BaselineEntry {
  passages: string[];
  phones: string[];
}
export interface Baseline {
  pages: Record<string, BaselineEntry>;
}

export function entryFrom(page: PageResult): BaselineEntry {
  return {
    passages: [...new Set(page.passages.map((p) => p.hash))].sort(),
    phones: [...page.phones].sort(),
  };
}

export function serializeBaseline(b: Baseline): string {
  const pages: Record<string, BaselineEntry> = {};
  for (const url of Object.keys(b.pages).sort()) pages[url] = b.pages[url]!;
  return `${JSON.stringify({ pages }, null, 2)}\n`;
}

export function parseBaseline(text: string): Baseline {
  const data = JSON.parse(text) as Baseline;
  if (!data || typeof data.pages !== 'object') throw new Error('data/source-pages.json has no "pages"');
  return data;
}

export type AcceptResult =
  | { ok: true; baseline: Baseline; kept: string[] }
  | { ok: false; missing: ExpectedPhone[] };

export function acceptBaseline(expected: Expected, pages: PageResult[], old: Baseline | null): AcceptResult {
  const next: Baseline = { pages: {} };
  const kept: string[] = [];
  for (const { url } of expected.pages) {
    const page = pages.find((p) => p.url === url);
    if (page?.readable) {
      next.pages[url] = entryFrom(page);
      continue;
    }
    kept.push(url);
    const previous = old?.pages[url];
    if (previous) next.pages[url] = previous;
    else if (isByHand(url)) next.pages[url] = { passages: [], phones: [] };
  }
  const onSomePage = new Set(Object.values(next.pages).flatMap((e) => e.phones));
  const missing = expected.phones.filter((p) => !onSomePage.has(p.key));
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, baseline: next, kept };
}

// ---------------------------------------------------------------- Findings

export interface Finding {
  level: 'fix' | 'look';
  /** Stable text for the fingerprint. Never holds a date that moves. */
  key: string;
  text: string;
}
export interface ByHandRow {
  url: string;
  reason: string;
  note?: string;
}
export interface Review {
  fixNow: Finding[];
  lookAt: Finding[];
  byHand: ByHandRow[];
  fine: { numbers: number; numbersTotal: number; pages: number; pagesTotal: number };
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function isByHand(url: string): boolean {
  return hostOf(url) in BY_HAND;
}

function sameSite(a: string, b: string): boolean {
  const strip = (h: string) => h.replace(/^www\./, '');
  return strip(hostOf(a)) === strip(hostOf(b));
}

function isHome(url: string): boolean {
  try {
    return new URL(url).pathname.replace(/\/+$/, '') === '';
  } catch {
    return false;
  }
}

/** For text that came from a page or its address: one line, no backticks, no control characters. */
export function code(text: string, max = MAX_SHOWN_CHARS): string {
  const clean = text
    .replace(/[`\p{C}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
  return `\`${clean}\``;
}

export function daysBetween(from: string, to: string): number {
  const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
  return Math.round((ms(to) - ms(from)) / 86_400_000);
}

const list = (urls: string[]) => urls.join(', ');
const phoneName = (p: ExpectedPhone) => `${p.label}, ${p.display}`;

export function review(input: {
  expected: Expected;
  pages: PageResult[];
  baseline: Baseline;
  today: string;
}): Review {
  const { expected, pages, baseline, today } = input;
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const kindOf = new Map(expected.pages.map((p) => [p.url, p.kind]));
  const fix: Finding[] = [];
  const look: Finding[] = [];
  const badPhones = new Set<string>();
  const badPages = new Set<string>();
  const byHand: ByHandRow[] = [];

  // Numbers
  const gone: Finding[] = [];
  for (const p of expected.phones) {
    const readableWith = pages.filter((pg) => pg.readable && pg.phones.includes(p.key));
    const had = Object.entries(baseline.pages).filter(([, e]) => e.phones.includes(p.key)).map(([u]) => u);
    const hadPages = had.map((u) => byUrl.get(u)).filter((pg): pg is PageResult => !!pg);
    const unreadable = hadPages.filter((pg) => !pg.readable).map((pg) => pg.url);
    if (readableWith.length === 0) {
      badPhones.add(p.key);
      if (unreadable.length === 0) {
        const where = had.length ? ` It used to be on: ${list(had)}.` : ' It was on none of the pages in the baseline either.';
        fix.push({ level: 'fix', key: `phone-missing:${p.key}`, text: `${phoneName(p)}: not found on any page we could read.${where}` });
      } else {
        look.push({
          level: 'look',
          key: `phone-unchecked:${p.key}`,
          text: `${phoneName(p)}: could not be checked, because the pages that had it could not be read: ${list(unreadable)}.`,
        });
      }
      continue;
    }
    for (const pg of hadPages) {
      if (pg.readable && !pg.phones.includes(p.key)) {
        badPhones.add(p.key);
        gone.push({
          level: 'look',
          key: `phone-moved:${p.key}:${pg.url}`,
          text: `${phoneName(p)}: no longer on ${pg.url}. It is still on: ${list(readableWith.map((r) => r.url))}.`,
        });
      }
    }
  }
  const unchecked = look.splice(0);

  // Pages
  const change: Finding[] = [];
  const unread: Finding[] = [];
  const missing: Finding[] = [];
  for (const { url } of expected.pages) {
    const pg = byUrl.get(url);
    if (!pg) continue;
    const handReason = BY_HAND[hostOf(url)];
    if (handReason) byHand.push({ url, reason: handReason, note: pg.readable ? undefined : pg.reason });
    if (pg.gone) {
      badPages.add(url);
      fix.push({ level: 'fix', key: `gone:${url}`, text: `${url}: the page is gone (${pg.reason}).` });
    } else if (pg.finalUrl && !sameSite(url, pg.finalUrl)) {
      badPages.add(url);
      fix.push({ level: 'fix', key: `elsewhere:${url}`, text: `${url}: now leads to another site, ${code(pg.finalUrl)}.` });
    } else if (kindOf.get(url) === 'source' && pg.finalUrl && isHome(pg.finalUrl) && !isHome(url)) {
      badPages.add(url);
      fix.push({ level: 'fix', key: `home:${url}`, text: `${url}: now leads to the site's home page, ${code(pg.finalUrl)}.` });
    }
    const entry = baseline.pages[url];
    if (!entry) {
      badPages.add(url);
      missing.push({ level: 'look', key: `unbaselined:${url}`, text: `${url}: not in data/source-pages.json yet.` });
    }
    if (!pg.readable) {
      if (!handReason && !pg.gone) {
        badPages.add(url);
        unread.push({ level: 'look', key: `unreadable:${url}:${pg.reason}`, text: `${url}: could not be read (${code(pg.reason ?? 'unknown', 60)}).` });
      }
      continue;
    }
    if (entry) {
      const before = new Set(entry.passages);
      const now = new Set(pg.passages.map((p) => p.hash));
      const added = pg.passages.filter((p) => !before.has(p.hash));
      const removed = entry.passages.filter((h) => !now.has(h));
      if (added.length || removed.length) {
        badPages.add(url);
        const shown = added.slice(0, MAX_ADDED_SHOWN).map((p) => `\n  - ${code(p.text)}`).join('');
        change.push({
          level: 'look',
          key: `words:${url}:${added.map((p) => p.hash).sort().join(',')}:${[...removed].sort().join(',')}`,
          text: `${url}: the words changed. ${added.length} passage(s) added, ${removed.length} removed.${shown}`,
        });
      }
    }
  }

  // Dates
  const stale = expected.checkedOn.filter((c) => daysBetween(c.date, today) > STALE_DAYS);
  const staleFindings: Finding[] = [];
  if (stale.length) {
    const oldest = [...stale].sort((a, b) => a.date.localeCompare(b.date))[0]!;
    staleFindings.push({
      level: 'look',
      key: `stale:${oldest.date}:${stale.length}`,
      text: `${stale.length} source page(s) were last read more than ${STALE_DAYS} days ago. The oldest was read on ${oldest.date}: ${oldest.url}.`,
    });
  }

  const lookAt = [...unchecked, ...gone, ...change, ...unread, ...missing, ...staleFindings];
  const pagesTotal = expected.pages.filter((p) => !isByHand(p.url)).length;
  return {
    fixNow: fix,
    lookAt,
    byHand,
    fine: {
      numbers: expected.phones.length - badPhones.size,
      numbersTotal: expected.phones.length,
      pages: expected.pages.filter((p) => !isByHand(p.url) && !badPages.has(p.url)).length,
      pagesTotal,
    },
  };
}

export function fingerprint(r: Pick<Review, 'fixNow' | 'lookAt'>): string {
  const keys = [...r.fixNow, ...r.lookAt].map((f) => `${f.level}:${f.key}`).sort();
  return createHash('sha256').update(keys.join('\n')).digest('hex').slice(0, 16);
}

export function fingerprintFrom(body: string): string | null {
  const all = [...body.matchAll(new RegExp(`<!-- ${FINGERPRINT_MARK}: ([0-9a-f]+) -->`, 'g'))];
  return all.at(-1)?.[1] ?? null;
}

// ---------------------------------------------------------------- Report

export function renderReport(r: Review, today: string): string {
  const out: string[] = ['# Source check: phone numbers and pages', '', `Date: ${today}`, ''];
  const section = (title: string, items: Finding[]) => {
    if (!items.length) return;
    out.push(`## ${title}`, '', ...items.map((f) => `- ${f.text}`), '');
  };
  section('Fix now', r.fixNow);
  section('Look at', r.lookAt);
  const any = r.fixNow.length + r.lookAt.length > 0;
  if (!any) out.push('Nothing needs a person.', '');
  if (r.byHand.length) {
    out.push('## Check by hand', '', 'These pages cannot be checked by a program. Please open them now and then.', '');
    for (const h of r.byHand) out.push(`- ${h.url}: ${h.reason}${h.note ? ` (this visit: ${code(h.note, 60)})` : ''}`);
    out.push('');
  }
  out.push(
    '## Fine',
    '',
    `- ${r.fine.numbers} of ${r.fine.numbersTotal} phone numbers are fine.`,
    `- ${r.fine.pages} of ${r.fine.pagesTotal} pages are fine.`,
    '',
  );
  if (any) {
    out.push(
      '## What to do',
      '',
      '1. Open the page and read it.',
      '2. If our step or number is wrong, correct `src/content/recovery/` and reprint the front-desk sheet.',
      '3. Update `checkedOn` for the pages you reread.',
      '4. Run `npm run sources:accept`, then commit `data/source-pages.json`.',
      '',
    );
  }
  out.push(`<!-- ${FINGERPRINT_MARK}: ${fingerprint(r)} -->`, '');
  return out.join('\n');
}
