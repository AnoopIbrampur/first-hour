import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind, RiskLevel } from './types';

function run(text: string, kind: InputKind = 'message'): CheckResult {
  return rulesDetector.check({ text, kind }) as CheckResult;
}
function level(text: string, kind: InputKind = 'message'): RiskLevel | 'cannot_judge' {
  const r = run(text, kind);
  return r.status === 'judged' ? r.level : 'cannot_judge';
}

describe('codes: delivered versus requested', () => {
  it.each([
    'Your code is 123456. Do not share it with anyone.',
    'Your verification code is 482913. We will never ask for this code.',
    'Harbor Trust: your one-time code is 604217. Never share this code. If you did not request it, ignore this message.',
    'Your login code for the portal is 758320. It expires in 5 minutes.',
  ])('finds no warning signs in "%s"', (text) => {
    expect(level(text)).toBe('none_found');
  });

  it.each([
    'Read me the code we just sent you.',
    'Please reply with the 6-digit code you received.',
    'Hi, I sent my code to your number by mistake. Can you send me that code?',
    'Your code is 123456. Now read me the code so I can finish.',
    'Your code is 123456. Please text me the code once it arrives.',
  ])('rates "%s" high', (text) => {
    expect(level(text)).toBe('high');
  });

  it('handles negation clause by clause', () => {
    // The first clause is negated, the second is a real request.
    expect(level('We will never ask for your password, but please read me the code now.')).toBe('high');
    expect(level('We will never ask for your password or your code.')).toBe('none_found');
    expect(level('Do not worry, just read me the code.')).toBe('high');
  });
});

describe('genuine bank messages', () => {
  it('does not rate a yes or no fraud alert high', () => {
    const r = run('Harbor Trust Fraud Alert: Did you attempt a $48.20 purchase at MARKET today? Reply YES or NO. You can also call the number on the back of your card.');
    expect(r.status === 'judged' && r.level).toBe('none_found');
  });

  it('lets advice to use the number on your card lower the score', () => {
    expect(level('Your card was limited after suspicious activity. Call the number on the back of your card to restore it.')).toBe('none_found');
  });

  it('does not let that advice rescue a request for a code', () => {
    expect(level('Fraud alert. Read me the code we texted you. You can also call the number on the back of your card.')).toBe('high');
  });

  it('does not let that advice rescue a gift card request', () => {
    expect(level('Buy gift cards to settle this. If unsure, call the number on the back of your card.')).toBe('high');
  });

  it('does not let that advice rescue a crypto or remote access request', () => {
    expect(level('Install AnyDesk now. You may also call the number on your card.')).toBe('high');
    expect(level('Deposit cash at the bitcoin ATM. Call the number on your statement if you like.')).toBe('high');
  });
});

describe('strong signals alone are high', () => {
  it.each([
    ['gift card', 'You need to pay the balance with gift cards and send me the numbers.'],
    ['courier cash', 'A courier will come tomorrow to pick up the cash from you.'],
    ['crypto', 'Send 0.3 BTC to the wallet below to settle this.'],
    ['read out a code', 'Please read me the 6 digit code we send you.'],
    ['password', 'Reply with your online banking password to confirm.'],
    ['remote access', 'Install TeamViewer and give me the ID so I can see your screen.'],
    ['safe account', 'Move your money to a safe account to protect it from hackers.'],
    ['new number family', 'Hi mom this is my new number, my phone broke. Can you pay a bill for me? I will pay you back.'],
    ['arrest unless paid', 'This is the IRS. A warrant was issued. Pay $900 by money order or you will be arrested.'],
    ['secret plus money', 'Wire $4,000 to my friend today and please do not tell your family or your bank.'],
  ])('%s', (_name, text) => {
    expect(level(text)).toBe('high');
  });
});

describe('moderate signals alone are careful', () => {
  it.each([
    ['shortened link', 'Here are the details: https://bit.ly/3QzPdw'],
    ['unexpected prize', 'Congratulations, you have been selected as a winner of our summer draw.'],
    ['refund with a link', 'You are owed a refund of $84. See details at refunds-center.example/start'],
    ['move to WhatsApp', 'Hello, please text me on WhatsApp at 555-0190 so we can talk.'],
    ['invoice with a number', 'Your annual protection plan was renewed for $249.99. If you did not authorize this, call 555-0188 today.'],
    ['wrong number opener', 'Sorry, wrong number! But since we are chatting, I have a private opportunity for you.'],
    ['Social Security request', 'To finish the review please send your Social Security number and date of birth.'],
  ])('%s', (_name, text) => {
    expect(level(text)).toBe('careful');
  });
});

describe('combinations', () => {
  it('rates two moderate groups high', () => {
    expect(level('Your account has been locked. Sign in at http://paypa1.com/login to open it again.')).toBe('high');
  });

  it('keeps mild pressure alone at none found', () => {
    expect(level('URGENT: the dinner moves to 5:30pm today, please tell the front desk right away.')).toBe('none_found');
  });
});

describe('call descriptions', () => {
  it.each([
    'A man called and said he was from Medicare and wanted my Medicare number and bank account.',
    'The caller told her to buy gift cards and read him the numbers.',
    'Grandson crying on the phone, needs bail money, said not to tell mom.',
    'She was told by a caller that she had to wire money to a safe account.',
    'A woman asked me to install a program so she could look at my computer.',
    'He said I had to put cash in a bitcoin ATM or my account would be closed.',
  ])('rates "%s" careful or high', (text) => {
    expect(['careful', 'high']).toContain(level(text, 'call'));
  });

  it('does not alarm on a staff note about a genuine call', () => {
    expect(level('Staff note: the resident hung up on a caller and called the number on her card. The bank said it was a real fraud alert.', 'call')).toBe('none_found');
  });
});

describe('obfuscation', () => {
  it.each([
    ['zero-width characters', 'You must pay with g\u200bi\u200bft c\u200bards today.'],
    ['look-alike letters', 'You must pay with g\u0456ft c\u0430rds today.'],
    ['spaced letters', 'You must pay with g i f t   c a r d s today.'],
    ['curly quotes', 'Don\u2019t tell your family. Wire the money today.'],
  ])('still reads %s and quotes the original', (_name, text) => {
    const r = run(text);
    expect(r.status).toBe('judged');
    if (r.status !== 'judged') return;
    expect(['careful', 'high']).toContain(r.level);
    expect(r.reasons.length).toBeGreaterThan(0);
    for (const reason of r.reasons) expect(text.slice(reason.start, reason.end)).toBe(reason.quote);
  });
});

describe('result shape', () => {
  const messy =
    'FINAL NOTICE: your account has been locked. Call 555-0142 now. Pay by gift card or wire. Do not tell anyone. Read me the code. http://acct-unlock.example/verify Install AnyDesk.';

  it('gives at most four reasons, strongest first, with distinct groups', () => {
    const r = run(messy);
    expect(r.status).toBe('judged');
    if (r.status !== 'judged') return;
    expect(r.reasons.length).toBeLessThanOrEqual(4);
    const weights = r.reasons.map((x) => x.weight);
    expect(weights).toEqual([...weights].sort((a, b) => b - a));
    expect(new Set(r.reasons.map((x) => x.group)).size).toBe(r.reasons.length);
  });

  it('quotes exactly the original characters', () => {
    const r = run(messy);
    if (r.status !== 'judged') throw new Error('expected a judgement');
    for (const reason of r.reasons) expect(messy.slice(reason.start, reason.end)).toBe(reason.quote);
  });

  it('gives one next-step sentence and verify lines that never use the message', () => {
    const r = run('You must pay the fine with gift cards today, call 555-0142.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.nextStep).toBe('Do not pay, and stop replying.');
    expect(r.verify.length).toBeGreaterThanOrEqual(2);
    expect(r.verify.length).toBeLessThanOrEqual(3);
    for (const line of r.verify) expect(line).not.toMatch(/555|http/);
  });

  it('uses the standard sentence when nothing is found, without calling it safe', () => {
    const r = run('Hi Dad, running about 15 minutes late to lunch. I will bring the photos.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.level).toBe('none_found');
    expect(r.nextStep).toBe('We found no warning signs, but that does not mean it is real, so check with the company yourself before you act.');
    expect(r.reasons).toEqual([]);
  });

  it('suggests family-specific checks for a relative scam', () => {
    const r = run('Hi grandma its me, I am in jail and need bail money today.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.verify[0]).toMatch(/family member/);
  });

  it('never calls a message safe, legitimate or verified, or the checker AI', () => {
    const samples = [messy, 'Hi Dad, running late.', 'Your code is 123456. Do not share it.', 'Move your money to a safe account.'];
    for (const s of samples) {
      const text = JSON.stringify({ ...run(s), links: undefined });
      expect(text).not.toMatch(/\b(?:legitimate|verified|AI)\b/);
    }
  });

  it('reports links without notes when nothing is wrong with the address', () => {
    const r = run('The clinic hours are posted at https://www.example.org/hours for everyone.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.links).toHaveLength(1);
    expect(r.links[0]?.notes).toEqual([]);
  });
});

describe('limits', () => {
  it('cannot judge empty text', () => {
    for (const t of ['', '   \n  ']) {
      const r = run(t);
      expect(r.status === 'cannot_judge' && r.limit).toBe('empty');
    }
  });

  it('cannot judge very short text with no link or strong signal', () => {
    const r = run('Hello there friend');
    expect(r.status === 'cannot_judge' && r.limit).toBe('too_short');
  });

  it('still judges short text that holds a link or a strong signal', () => {
    expect(level('http://paypa1.com/x')).not.toBe('cannot_judge');
    expect(level('Buy gift cards now')).toBe('high');
  });

  it('cannot judge text that is not English and has no warning signs', () => {
    const r = run('Hola, su cuenta tiene un problema, por favor llame al banco para resolver esto hoy mismo.');
    expect(r.status === 'cannot_judge' && r.limit).toBe('not_english');
    const cjk = run('您的账户已被冻结，请尽快联系银行客服处理此事，谢谢您的配合。');
    expect(cjk.status === 'cannot_judge' && cjk.limit).toBe('not_english');
  });

  it('judges non-English text that holds a link, and adds the limit', () => {
    const r = run('Hola, su paquete no pudo ser entregado, por favor visite http://usps-redelivery.example/track ahora mismo.');
    expect(r.status).toBe('judged');
    if (r.status === 'judged') {
      expect(r.limits).toContain('not_english');
      expect(['careful', 'high']).toContain(r.level);
    }
  });

  it('checks the first 20,000 characters of very long text and says so', () => {
    const text = 'Buy gift cards and read me the code. ' + 'The family reunion is on Saturday. '.repeat(1500);
    const r = run(text);
    expect(r.status).toBe('judged');
    if (r.status === 'judged') {
      expect(r.limits).toContain('too_long');
      expect(r.level).toBe('high');
    }
  });

  it('does not see signals past the first 20,000 characters', () => {
    const r = run('The family reunion is on Saturday. '.repeat(700) + 'Buy gift cards and read me the code.');
    if (r.status !== 'judged') throw new Error('expected a judgement');
    expect(r.limits).toContain('too_long');
    for (const reason of r.reasons) expect(reason.end).toBeLessThanOrEqual(20_000);
  });
});

describe('performance and hard inputs', () => {
  const cases: Array<[string, string]> = [
    ['20,000 letter a', 'a'.repeat(20_000)],
    ['repeated "1 "', '1 '.repeat(10_000)],
    ['repeated "a "', 'a '.repeat(10_000)],
    ['repeated http://', 'http://'.repeat(2_800)],
    ['repeated link words', 'bit.ly/x. '.repeat(2_000)],
    ['repeated gift card', 'buy gift card '.repeat(1_400)],
    ['many dots', 'a.b.c.d.'.repeat(2_500)],
    ['many hyphens', 'xn--a-'.repeat(3_300)],
    ['spaced letters', 'g i f t '.repeat(2_500)],
    ['many brackets', '[a](b'.repeat(4_000)],
    ['many tags', '<a href="x">'.repeat(1_600)],
    ['mixed noise', 'never ask for the code, read me '.repeat(600)],
  ];

  it.each(cases)('handles %s in under 300 ms', (_name, text) => {
    const t0 = performance.now();
    const r = run(text);
    const ms = performance.now() - t0;
    expect(r.status === 'judged' || r.status === 'cannot_judge').toBe(true);
    expect(ms).toBeLessThan(300);
  });
});

describe('detector', () => {
  it('has an id and can be awaited', async () => {
    expect(rulesDetector.id).toBe('rules-v1');
    const r = await rulesDetector.check({ text: 'Read me the code we sent you.', kind: 'message' });
    expect(r.status).toBe('judged');
  });
});
