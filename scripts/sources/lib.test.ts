import { describe, expect, it } from 'vitest';
import {
  acceptBaseline,
  analyseDocument,
  BY_HAND,
  code,
  collectExpected,
  daysBetween,
  evaluateFetch,
  entryFrom,
  fingerprint,
  fingerprintFrom,
  phoneFromTelHref,
  phonesInText,
  renderReport,
  review,
  type Baseline,
  type Expected,
  type Fetched,
  type PageResult,
} from './lib';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const filler = 'This is a long enough sentence about what to do after a scam, repeated for length. '.repeat(4);
const page = (inner: string) => `<html><body><main>${inner}<p>${filler}</p></main></body></html>`;

const T = '8005442943';
const expected: Expected = {
  pages: [
    { url: 'https://consumer.ftc.gov/a', kind: 'source' },
    { url: 'https://www.ssa.gov/b', kind: 'source' },
    { url: 'https://reportfraud.ftc.gov/', kind: 'contact' },
  ],
  phones: [{ key: T, label: 'Target', display: '1-800-544-2943' }],
  checkedOn: [
    { url: 'https://consumer.ftc.gov/a', date: '2026-12-01' },
    { url: 'https://www.ssa.gov/b', date: '2026-12-01' },
  ],
};

function read(url: string, inner: string, extra: Partial<Fetched> = {}): PageResult {
  const f: Fetched = { url, status: 200, finalUrl: url, contentType: 'text/html', ...extra };
  return evaluateFetch(f, parse(page(inner)), [T]);
}
function fail(url: string, f: Partial<Fetched>): PageResult {
  return evaluateFetch({ url, ...f }, null, [T]);
}
function baselineOf(pages: PageResult[]): Baseline {
  return { pages: Object.fromEntries(pages.map((p) => [p.url, entryFrom(p)])) };
}

const A = 'https://consumer.ftc.gov/a';
const B = 'https://www.ssa.gov/b';
const H = 'https://reportfraud.ftc.gov/';
const withPhone = '<p>Call Target at 1-800-544-2943 to report it.</p>';
const handPage = () => fail(H, { status: 200 });

function run(pages: PageResult[], base: Baseline, today = '2026-12-23') {
  return review({ expected, pages, baseline: base, today });
}
const quiet = () => {
  const pages = [read(A, withPhone), read(B, '<p>Nothing else to see in this section.</p>'), handPage()];
  return { pages, base: baselineOf(pages) };
};

describe('phone numbers', () => {
  it.each([
    ['1-800-555-0100'],
    ['(800) 555-0100'],
    ['800.555.0100'],
    ['+1 800 555 0100'],
    ['call 18005550100 now'],
    ['1\u00a0800\u2011555\u20110100'],
  ])('finds %s', (text) => {
    expect(phonesInText(text)).toEqual(['8005550100']);
  });
  it('reads tel links', () => {
    expect(phoneFromTelHref('tel:+18005550100')).toBe('8005550100');
    expect(phoneFromTelHref('tel:800-555-0100')).toBe('8005550100');
    expect(phoneFromTelHref('tel:1-800-MEDICARE')).toBeNull();
  });
  it('does not match inside a longer run of digits', () => {
    expect(phonesInText('128005550100')).toEqual([]);
    expect(phonesInText('800555010099')).toEqual([]);
    expect(phonesInText('Ref 1234 8005550100')).toEqual(['8005550100']);
    expect(phoneFromTelHref('tel:+448005550100')).toBeNull();
  });
  it('takes numbers from text and from tel links', () => {
    const doc = parse(page('<p>Plain 1-800-544-2943.</p>'));
    expect(analyseDocument(doc, [T, '8005550100']).phones).toEqual([T]);
    const link = parse(page('<p><a href="tel:+18005550100">Call us</a></p>'));
    expect(analyseDocument(link, [T, '8005550100']).phones).toEqual(['8005550100']);
  });
});

describe('passages', () => {
  const texts = (html: string) => analyseDocument(parse(html), []).passages.map((p) => p.text);
  it('counts nested lists once', () => {
    const t = texts(
      '<main><ul><li>The outer item is long enough to count here<ul><li>The inner item is also long enough to count</li></ul></li></ul></main>',
    );
    expect([...t].sort()).toEqual(['The inner item is also long enough to count', 'The outer item is long enough to count here']);
  });
  it('ignores nav, script, style, aside, footer, form and svg', () => {
    const noise = ['nav', 'aside', 'footer', 'form', 'noscript']
      .map((t) => `<${t}><p>Noise inside ${t} that is long enough to count.</p></${t}>`)
      .join('');
    const t = texts(
      `<main>${noise}<script>var x = "script text long enough to be counted";</script><style>.a{content:"style text long enough"}</style><svg><text>svg text that is long enough to count</text></svg><p>Only this one counts, it is long enough.</p></main>`,
    );
    expect(t).toEqual(['Only this one counts, it is long enough.']);
  });
  it('uses body when there is no main', () => {
    expect(texts('<body><p>Body text that is long enough to be a passage.</p></body>')).toHaveLength(1);
  });
  it('gives the same hash when only whitespace or quotes change', () => {
    const a = analyseDocument(parse('<main><p>It\u2019s a  long\n sentence that is long enough.</p></main>'), []);
    const b = analyseDocument(parse("<main><p>It's a long\u00a0sentence   that is long enough.</p></main>"), []);
    expect(a.passages[0]?.hash).toBe(b.passages[0]?.hash);
    expect(a.passages[0]?.hash).toHaveLength(10);
  });
  it('drops short passages unless they hold a phone number', () => {
    const t = texts('<main><p>Too short.</p><p>1-800-544-2943</p></main>');
    expect(t).toEqual(['1-800-544-2943']);
  });
});

describe('reading a response', () => {
  it('404 and 410 are gone', () => {
    expect(fail(A, { status: 404 }).gone).toBe(true);
    expect(fail(A, { status: 410 }).gone).toBe(true);
    expect(fail(A, { status: 403 }).gone).toBe(false);
  });
  it('refusals and errors are unreadable, with a reason', () => {
    expect(fail(A, { status: 403 })).toMatchObject({ readable: false, reason: 'status 403' });
    expect(fail(A, { error: 'ETIMEDOUT' })).toMatchObject({ readable: false, reason: 'error ETIMEDOUT' });
  });
  it('a 200 with under 200 characters is unreadable', () => {
    const r = evaluateFetch({ url: A, status: 200 }, parse('<main><p>Just a short page but over 25 characters.</p></main>'), []);
    expect(r.readable).toBe(false);
  });
  it('a bot check page is unreadable', () => {
    const r = evaluateFetch({ url: A, status: 200 }, parse('<body><p>Please complete the CAPTCHA to continue to the page.</p></body>'), []);
    expect(r).toMatchObject({ readable: false, reason: 'a bot check page' });
  });
});

describe('findings', () => {
  it('finds nothing when nothing changed', () => {
    const { pages, base } = quiet();
    const r = run(pages, base);
    expect(r.fixNow).toEqual([]);
    expect(r.lookAt).toEqual([]);
    expect(r.fine).toMatchObject({ numbers: 1, numbersTotal: 1, pages: 2, pagesTotal: 2 });
  });

  it('Fix now: a number is on no page and every page that had it was read', () => {
    const { base } = quiet();
    const now = [read(A, '<p>The number was removed from this page entirely.</p>'), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const r = run(now, base);
    expect(r.fixNow).toHaveLength(1);
    expect(r.fixNow[0]?.text).toContain('Target, 1-800-544-2943');
    expect(r.fixNow[0]?.text).toContain(A);
  });

  it('Look at: a number could not be checked because its pages were unreadable', () => {
    const { base } = quiet();
    const now = [fail(A, { status: 503 }), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const r = run(now, base);
    expect(r.fixNow).toEqual([]);
    expect(r.lookAt.map((f) => f.key)).toContain(`phone-unchecked:${T}`);
  });

  it('Fix now: a page is gone', () => {
    const { base } = quiet();
    const now = [fail(A, { status: 404 }), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const keys = run(now, base).fixNow.map((f) => f.key);
    expect(keys).toContain(`gone:${A}`);
  });

  it('Fix now: a page leads to another host', () => {
    const { base } = quiet();
    const now = [read(A, withPhone, { finalUrl: 'https://evil.example/@everyone' }), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const f = run(now, base).fixNow.find((x) => x.key === `elsewhere:${A}`);
    expect(f?.text).toContain('`https://evil.example/@everyone`');
  });

  it('www and plain host count as the same site', () => {
    const { base } = quiet();
    const now = [read(A, withPhone), read(B, '<p>Nothing else here at all today.</p>', { finalUrl: 'https://ssa.gov/b' }), handPage()];
    expect(run(now, base).fixNow).toEqual([]);
  });

  it('Fix now: a source page now leads to a home page, a contact page does not', () => {
    const { base } = quiet();
    const now = [read(A, withPhone, { finalUrl: 'https://consumer.ftc.gov/' }), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    expect(run(now, base).fixNow.map((f) => f.key)).toEqual([`home:${A}`]);
    const contact = [read(A, withPhone), read(B, '<p>Nothing else here at all today.</p>'), fail(H, { status: 200, finalUrl: H })];
    expect(run(contact, base).fixNow).toEqual([]);
  });

  it('Look at: a number is gone from one page but still on another', () => {
    const both = [read(A, withPhone), read(B, withPhone), handPage()];
    const base = baselineOf(both);
    const now = [read(A, withPhone), read(B, '<p>No number any more on this page.</p>'), handPage()];
    const r = run(now, base);
    expect(r.fixNow).toEqual([]);
    expect(r.lookAt.map((f) => f.key)).toContain(`phone-moved:${T}:${B}`);
  });

  it('Look at: the words changed, with counts, at most 5 added, each cut to 160', () => {
    const { base } = quiet();
    const added = Array.from({ length: 7 }, (_, i) => `<p>${`New passage number ${i} `.repeat(12)}</p>`).join('');
    const now = [read(A, withPhone + added), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const f = run(now, base).lookAt.find((x) => x.key.startsWith('words:'));
    expect(f?.text).toContain('7 passage(s) added, 0 removed');
    const items = f!.text.split('\n').filter((l) => l.startsWith('  - '));
    expect(items).toHaveLength(5);
    for (const l of items) expect(l.length).toBeLessThanOrEqual(4 + 162);
  });

  it('Look at: a page could not be read, naming the status', () => {
    const { base } = quiet();
    const now = [read(A, withPhone), fail(B, { status: 403 }), handPage()];
    const f = run(now, base).lookAt.find((x) => x.key.startsWith('unreadable:'));
    expect(f?.text).toContain('status 403');
  });

  it('Look at: a page is missing from the baseline', () => {
    const { pages, base } = quiet();
    delete base.pages[B];
    expect(run(pages, base).lookAt.map((f) => f.key)).toContain(`unbaselined:${B}`);
  });

  it('by-hand pages are listed, never reported as problems', () => {
    const { pages, base } = quiet();
    const r = run(pages, base);
    expect(r.byHand).toEqual([expect.objectContaining({ url: H, reason: BY_HAND['reportfraud.ftc.gov'] })]);
    expect(r.lookAt).toEqual([]);
    expect(BY_HAND).toHaveProperty(['www.identitytheft.gov']);
  });

  it('dates: 90 days is fine, 91 is one finding with the oldest date', () => {
    const { pages, base } = quiet();
    expect(daysBetween('2026-12-01', '2027-03-01')).toBe(90);
    expect(run(pages, base, '2027-03-01').lookAt).toEqual([]);
    const r = run(pages, base, '2027-03-02');
    expect(r.lookAt).toHaveLength(1);
    expect(r.lookAt[0]?.text).toContain('2 source page(s)');
    expect(r.lookAt[0]?.text).toContain('2026-12-01');
  });
});

describe('the report', () => {
  it('shows hostile page text only inside inline code', () => {
    const { base } = quiet();
    const hostile =
      '@everyone [click](http://evil.example) <img src=x onerror=alert(1)> ``` `` \n# Heading\r\n- item \u202e\u0000 @octocat and more words to pad this passage out';
    const now = [read(A, withPhone + `<p>${hostile}</p>`), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const r = run(now, base);
    const text = renderReport(r, '2026-12-23');
    expect(text).toContain('@everyone');
    const outside = text.replace(/`[^`\n]*`/g, '');
    for (const bad of ['@everyone', '@octocat', 'evil.example', '<img', 'onerror', 'Heading']) {
      expect(outside).not.toContain(bad);
    }
    for (const line of text.split('\n')) expect(line).not.toMatch(/^#+ .*(Heading)/);
  });
  it('code() strips backticks, line breaks and control characters', () => {
    expect(code('a`b\nc\u0000d\u2028e')).toBe('`a b c d e`');
  });
  it('has the expected sections, and leaves out the empty ones', () => {
    const { pages, base } = quiet();
    const clean = renderReport(run(pages, base), '2026-12-23');
    expect(clean).not.toContain('## Fix now');
    expect(clean).toContain('## Check by hand');
    expect(clean).toContain('## Fine');
    const now = [read(A, '<p>The number was removed from this page entirely.</p>'), pages[1]!, pages[2]!];
    const bad = renderReport(run(now, base), '2026-12-23');
    expect(bad.indexOf('## Fix now')).toBeLessThan(bad.indexOf('## Check by hand'));
    expect(bad.indexOf('## Fine')).toBeLessThan(bad.indexOf('## What to do'));
    expect(bad).toContain('npm run sources:accept');
  });
  it('the fingerprint does not depend on the date', () => {
    const { base } = quiet();
    const now = [read(A, '<p>The number was removed from this page entirely.</p>'), read(B, '<p>Nothing else here at all today.</p>'), handPage()];
    const one = renderReport(run(now, base, '2026-12-23'), '2026-12-23');
    const two = renderReport(run(now, base, '2026-12-30'), '2026-12-30');
    expect(fingerprintFrom(one)).toBe(fingerprintFrom(two));
    expect(fingerprintFrom(one)).toBe(fingerprint(run(now, base)));
    const other = renderReport(run([...now.slice(0, 1), fail(B, { status: 403 }), now[2]!], base), '2026-12-23');
    expect(fingerprintFrom(other)).not.toBe(fingerprintFrom(one));
  });
});

describe('accepting', () => {
  it('refuses while a number is on no page, and writes nothing', () => {
    const pages = [read(A, '<p>No number on this page at all.</p>'), read(B, '<p>None here either, nothing to see.</p>'), handPage()];
    const r = acceptBaseline(expected, pages, null);
    expect(r).toMatchObject({ ok: false });
    if (!r.ok) expect(r.missing[0]?.display).toBe('1-800-544-2943');
  });
  it('keeps the old entry of a page that could not be read', () => {
    const { pages, base } = quiet();
    const now = [fail(A, { status: 503 }), pages[1]!, pages[2]!];
    const r = acceptBaseline(expected, now, base);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.baseline.pages[A]).toEqual(base.pages[A]);
      expect(r.kept).toContain(A);
    }
  });
  it('a by-hand page with no old entry gets an empty one; another unreadable page gets none', () => {
    const now = [read(A, withPhone), fail(B, { status: 403 }), handPage()];
    const r = acceptBaseline(expected, now, null);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.baseline.pages[H]).toEqual({ passages: [], phones: [] });
      expect(r.baseline.pages[B]).toBeUndefined();
    }
  });
});

describe('collecting what to check', () => {
  it('skips 911, dedupes, and uses source and contact urls', () => {
    const src = { agency: 'FTC', title: 't', sourceUrl: 'https://consumer.ftc.gov/a', checkedOn: '2026-12-01' } as const;
    const steps = [
      { contacts: [{ label: 'E', phone: '911' }, { label: 'T', phone: '1-800-544-2943' }, { label: 'W', url: 'https://x.gov/' }] },
      { contacts: [{ label: 'T again', phone: '(800) 544-2943' }, { label: 'S', url: src.sourceUrl }] },
    ];
    const e = collectExpected([src], steps as never);
    expect(e.phones.map((p) => p.key)).toEqual([T]);
    expect(e.pages).toEqual([
      { url: src.sourceUrl, kind: 'source' },
      { url: 'https://x.gov/', kind: 'contact' },
    ]);
  });
});
