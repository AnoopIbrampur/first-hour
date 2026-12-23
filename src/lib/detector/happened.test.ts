import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind } from './types';

function judged(text: string, kind: InputKind = 'message') {
  const r = rulesDetector.check({ text, kind }) as CheckResult;
  if (r.status !== 'judged') throw new Error('expected a judgement');
  return r;
}

describe('something already happened: high', () => {
  const high: [string, InputKind][] = [
    ['I called the number on the screen and gave the man my code and he moved my savings.', 'call'],
    ['My mother read the caller the six digit number from her text and now her account is empty.', 'call'],
    ['I let the technician take over my computer and then he asked me to log into my bank.', 'call'],
    ['She bought four gift cards and read the numbers to the man on the phone.', 'call'],
    ['Grandpa sent the courier 8000 in cash this morning and they are asking for more.', 'call'],
    ['I wired 5000 to someone who said he was my grandson.', 'message'],
    ['He typed his password into the website from the link and then the money was gone.', 'message'],
    ['I clicked the link, typed my login, and later they took all my savings.', 'message'],
    ['The resident handed over her bank card and pin to a stranger at the door.', 'message'],
    ['She gave the caller her social security number and card number.', 'call'],
    ['My dad paid the crypto machine 2000 dollars because the agent said so.', 'call'],
    ['They emptied my account after I gave the support person remote access.', 'call'],
  ];
  it.each(high)('%s', (text, kind) => {
    const r = judged(text, kind);
    expect(r.level).toBe('high');
    expect(r.reasons.some((x) => x.title === 'Something may already have been shared or paid')).toBe(true);
    expect(r.nextStep).toContain('Choose "I already clicked, replied or paid" below to see what to do first.');
  });
});

describe('ordinary handovers are not high', () => {
  const calm = [
    'I gave the pharmacist my insurance card.',
    'I paid the plumber we always use.',
    'I read the nurse my Medicare number at my appointment.',
    'I typed the code into my own bank app.',
    'I gave my daughter the wifi password.',
    'I bought my grandson a gift card.',
  ];
  it.each(calm)('%s', (text) => {
    expect(judged(text).level).not.toBe('high');
  });
  it('hypothetical or negated handovers are not "already happened"', () => {
    for (const t of ['I did not give the man my code.', 'Never give the caller your password.', 'What if I gave someone my code?']) {
      expect(judged(t).reasons.some((x) => x.title === 'Something may already have been shared or paid')).toBe(false);
    }
  });
});

describe('wording of the advice', () => {
  it('uses the plain wording for messages and calls', () => {
    expect(judged('This is the Social Security office. Your number was used in a crime and a warrant is out. Do not tell anyone about this call.').nextStep).toContain(
      'Do not send money or details. Stop replying, and talk to someone you trust.',
    );
    expect(judged('This is the Social Security office. Your number was used in a crime and a warrant is out. Do not tell anyone about this call.', 'call').nextStep).toContain('Hang up, and talk to someone you trust.');
  });
});
