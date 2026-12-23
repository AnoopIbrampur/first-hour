import { describe, expect, it } from 'vitest';
import { analyzeLinks, registrable, skeleton } from './links';
import { normalize } from './normalize';

function analyze(text: string) {
  return analyzeLinks(normalize(text));
}
function titles(text: string): string[] {
  return analyze(text).hits.map((h) => h.title);
}

describe('registrable and skeleton', () => {
  it('finds the registrable domain', () => {
    expect(registrable('www.chase.com')).toBe('chase.com');
    expect(registrable('a.b.example.co.uk')).toBe('example.co.uk');
    expect(registrable('localhost')).toBe('localhost');
  });
  it('folds swapped letters', () => {
    expect(skeleton('paypa1')).toBe(skeleton('paypal'));
    expect(skeleton('arnazon')).toBe(skeleton('amazon'));
    expect(skeleton('netfiix')).toBe(skeleton('netflix'));
  });
});

describe('link analysis: addresses to flag', () => {
  it.each([
    ['digit for letter', 'Sign in at http://paypa1.com/login', 'Link copies a known name with swapped letters'],
    ['rn for m', 'Order: https://arnazon-orders.example/track', 'Link copies a known name with swapped letters'],
    ['brand in subdomain', 'Visit https://chase.secure-login.example/verify', 'Link puts a known name in front of another site'],
    ['brand with hyphen', 'Track it at usps-redelivery.example/track', 'Link uses a known name on another site'],
    ['userinfo trick', 'Go to http://chase.com@evil.ru/login', 'Link hides where it really goes'],
    ['IP address', 'Open http://192.168.4.20/login now', 'Link goes to a number address, not a name'],
    ['punycode', 'Sign in: https://xn--paypa-7ve.example/signin', 'Link uses a disguised address'],
    ['mixed alphabet', 'Sign in: https://p\u0430ypal.com/signin', 'Link uses look-alike or hidden letters'],
    ['shortener', 'Pay here https://bit.ly/3abcde', 'Link hides where it goes'],
    ['another shortener', 'See tinyurl.com/abc123', 'Link hides where it goes'],
    ['fake com in subdomain', 'Pay https://bank.com.verify-now.example/pay', 'Link pretends to be another site'],
    ['scam words', 'Fix it at acct-unlock.example', 'Link address has words like "secure" or "login"'],
    ['defanged', 'hxxp://paypa1[.]com/login', 'Link copies a known name with swapped letters'],
  ])('flags %s', (_name, text, title) => {
    expect(titles(text)).toContain(title);
  });

  it('flags link text that shows one site but goes to another (markdown)', () => {
    expect(titles('[chase.com/account](http://evil.example/login)')).toContain('Link text shows one site but goes to another');
  });

  it('flags link text that shows one site but goes to another (html)', () => {
    expect(titles('<a href="http://evil.example/x">www.paypal.com</a>')).toContain('Link text shows one site but goes to another');
  });

  it('treats a risky ending as only a mild factor', () => {
    const hits = analyze('see http://garden-club.xyz/news').hits;
    expect(hits.length).toBeGreaterThan(0);
    expect(Math.max(...hits.map((h) => h.weight))).toBeLessThan(0.2);
  });

  it('flags a message that names a company but links elsewhere', () => {
    expect(titles('USPS: pay your fee at http://example-pay.example/x')).toContain('Names a company, but the link goes somewhere else');
  });

  it('flags a company name on a free email address', () => {
    const r = analyze('From: Chase Alerts <chase.alerts@gmail.com>\nYour card is locked.');
    expect(r.hits.map((h) => h.id)).toContain('free_mail_brand');
  });
});

describe('link analysis: addresses not to flag', () => {
  it.each([
    ['real bank domain', 'Sign in at https://www.chase.com/personal'],
    ['real USPS subdomain', 'Track at https://tools.usps.com/go/TrackConfirmAction'],
    ['plain site', 'Details at https://www.example.org/events'],
    ['email address', 'Write to help@example.com for details.'],
    ['file name', 'Open report.pdf and the notes.txt file.'],
    ['sentence end', 'See you at 5.Please come.'],
    ['version number', 'Version 3.2.1 is out.'],
  ])('does not flag %s', (_name, text) => {
    expect(analyze(text).hits).toEqual([]);
  });

  it('returns the link without notes and never calls it safe', () => {
    const r = analyze('Sign in at https://www.chase.com/personal');
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]?.host).toBe('www.chase.com');
    expect(r.findings[0]?.notes).toEqual([]);
  });

  it('quotes exactly the original characters of a link', () => {
    const text = 'Open hxxp://paypa1[.]com/login today';
    const r = analyze(text);
    const h = r.hits[0];
    expect(h).toBeDefined();
    expect(text.slice(h?.start, h?.end)).toBe(h?.quote);
    expect(h?.quote).toBe('hxxp://paypa1[.]com/login');
  });
});
