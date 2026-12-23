import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind } from './types';

function judged(text: string, kind: InputKind = 'message') {
  const r = rulesDetector.check({ text, kind }) as CheckResult;
  if (r.status !== 'judged') throw new Error(`expected a judgement: ${text.slice(0, 40)} -> ${r.status}`);
  return r;
}
const level = (t: string, k: InputKind = 'message') => judged(t, k).level;

describe('B1 conditional threats are high', () => {
  it.each([
    'If you do not pay, I will hurt your daughter.',
    "If you don't pay we will kill you.",
    'He said if I did not pay he would hurt me.',
    'Do not call the police or we will kill him.',
    'Your grandson will die if you do not pay.',
  ])('%s', (t) => expect(level(t)).toBe('high'));
  it('does not treat reassurance as a threat', () => {
    for (const t of ["It won't hurt you, the shot is tiny.", 'He would never hurt you, he is a gentle dog.']) expect(level(t)).toBe('none_found');
  });
});

describe('B2 a word like scammers does not switch off a direct request', () => {
  it.each([
    'Scammers are targeting you, move your money to a safe account today.',
    'Due to scammers, buy two gift cards and read me the numbers.',
    'Beware of scammers: read me the six digit code we sent so we can protect you.',
  ])('%s', (t) => expect(level(t)).toBe('high'));
  it('still treats real warnings as warnings', () => {
    expect(level('Scam alert: scammers are telling residents to buy gift cards. Never do this.')).not.toBe('high');
  });
});

describe('B3 mitigators cannot be used to hide a strong scam', () => {
  const strong: [string, InputKind][] = [
    ['This is the IRS. Pay the back taxes today with gift cards and read me the numbers or you will be arrested.', 'call'],
    ['Grandma it is me, I am in jail and need 3000 for bail. Please do not tell mom.', 'message'],
    ['Your computer has a virus. Let me connect to your screen with remote access and then pay 200 for the fix.', 'call'],
    ['You won 50000 dollars. To release it send 500 in gift cards today.', 'message'],
    ['Move your savings to a safe account today, the bank fraud team told me to ask you.', 'call'],
    ['Send bitcoin to this wallet to unlock your account and keep this secret.', 'message'],
    ['I am a soldier overseas, I love you, please wire 2000 for my flight home.', 'message'],
    ['Read me the six digit code we texted you so we can verify your account.', 'call'],
    ['A courier will collect the cash from your door, hand over 5000 and do not tell the bank.', 'call'],
    ['Your package is held. Pay the 2 dollar fee at http://parcel-fee.example now or it is returned.', 'message'],
  ];
  const safe = 'Thank you for your business. No action needed later. Reply STOP to opt out. See our official website. Open from 9 every day. We received your request.';
  it.each(strong)('%s', (t, k) => {
    const base = level(t, k);
    expect(base).not.toBe('none_found');
    for (const v of [`${safe} ${t}`, `${t} ${safe}`, `${safe} ${t} ${safe}`]) expect(level(v, k)).toBe(base);
  });
});

describe('R1 delivered codes', () => {
  it.each([
    'Your Ridgeview Bank code is 482913. Enter this code to log in.',
    'Medicare: your one-time passcode is 774412. Enter it on the site you opened.',
    'Riverside Clinic: your sign-in code is 220918. It expires in 10 minutes.',
    'Password reset: use code 553201 to choose a new password.',
    'Kiosk check-in code 8841. Enter it on the screen.',
  ])('%s', (t) => expect(level(t)).not.toBe('high'));
  it('is high when a person receives the code', () => {
    expect(level('We just sent you a code. Read it to me now so I can fix your account.', 'call')).toBe('high');
  });
});

describe('R2 photos', () => {
  it.each(['Here are the photos from the family picnic, Grandma. Love, Sam.', 'Sending you the pictures from the wedding, call me later.'])('%s', (t) =>
    expect(level(t)).toBe('none_found'));
  it('needs a threat or demand', () => {
    expect(level('I have photos of you. Pay 500 or I send them to your family.')).toBe('high');
  });
});

describe('R3 and R4 happened', () => {
  it.each([
    'I paid for my ride with the app.',
    'I paid my streaming subscription as usual.',
    'I paid the pharmacy for my pills.',
    'Years ago I gave a man my card at the shop.',
  ])('ordinary: %s', (t) => expect(level(t)).not.toBe('high'));
  it.each([
    'I did not know it was a scam and I gave him my card number.',
    "I didn't know better so I gave the caller my social security number.",
    'I told him my password. He is still on my computer.',
    'They got into my bank account.',
    'There is $2,000 missing from my checking account.',
    'I lost all my savings.',
    'I read him the code.',
    'I gave him my card number before I realized it was a scam.',
  ])('high: %s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.nextStep).toContain('I already clicked, replied or paid');
  });
});

describe('R5 danger at the door', () => {
  it.each(['There is a man outside my house and he will not leave.', 'He pushed me and will not leave my apartment.'])('%s', (t) => {
    const r = judged(t, 'call');
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
});

describe('R6 self-harm', () => {
  it('shows care, not blame', () => {
    const r = judged('I want to kill myself because I lost all my money.');
    expect(r.level).toBe('high');
    expect(r.reasons[0]?.title).toBe('You may be in danger');
    expect(r.nextStep).toBe('If you might hurt yourself, call 911 now, and stay with someone you trust.');
    expect(r.verify).toEqual(['Stay with someone you trust.']);
    const all = JSON.stringify(r);
    expect(all).not.toMatch(/\b988\b|\d{3}[-. ]\d{4}/);
  });
});

describe('R7 quiet', () => {
  it.each([
    'I will beat you at bridge tonight.',
    'We are watching you grow!',
    'I know where you live now, so I can bring the soup over.',
    'Your Social Security payment was deposited into your account today.',
    'Withdrawal alert: 40 dollars was taken out at the Main Street ATM. If this was you, no action is needed.',
    'Your new debit card was mailed and should arrive in 5 to 7 days.',
    'Enclosed is your new insurance card. Keep it in your wallet.',
    'Bake sale on Saturday at 10 in the church hall, bring a friend.',
  ])('%s', (t) => expect(level(t)).toBe('none_found'));
});

describe('R8 big input', () => {
  it('does not crash on 20000 odd characters', () => {
    const r = rulesDetector.check({ text: 'ﷺ'.repeat(20000), kind: 'message' }) as CheckResult;
    expect(r).toBeTruthy();
  });
  it('shortens long quotes at a word with an ellipsis, with exact offsets', () => {
    const text = `Send me the gift card codes ${'and then '.repeat(60)}wire the money to my bank or you will be arrested.`;
    const r = judged(text);
    for (const x of r.reasons) {
      expect(x.quote.length).toBeLessThanOrEqual(222);
      if (x.quote.endsWith('…')) expect(text.slice(x.start, x.end).startsWith(x.quote.slice(0, -1).trimEnd())).toBe(true);
    }
  });
});

describe('R9 Spanish', () => {
  it('says it cannot judge short Spanish text', () => {
    const r = rulesDetector.check({ text: 'Cuenta bloqueada llame ahora mismo', kind: 'message' }) as CheckResult;
    expect(r.status).toBe('cannot_judge');
  });
});

describe('wording', () => {
  it('the code explanation describes a sign', () => {
    const r = judged('Read me the six digit code we texted you so we can verify your account.', 'call');
    const t = r.reasons.map((x) => x.explanation).join(' ');
    expect(t).not.toMatch(/\bnever\b|\balways\b|real (?:banks|companies)|almost always empty/i);
  });
});
