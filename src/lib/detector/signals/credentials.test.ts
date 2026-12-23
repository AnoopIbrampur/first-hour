import { describe, expect, it } from 'vitest';
import { groupHits, strongest } from './testUtil';

describe('credentials signals', () => {
  it.each([
    ['read the code', 'Read me the six digit code we just sent you.', 0.9],
    ['send the code', 'Can you send me that code? I sent it to you by mistake.', 0.9],
    ['reply with PIN', 'Reply with your PIN to confirm the charge.', 0.9],
    ['type a password', 'Enter your password at the link below.', 0.9],
    ['bank login', 'I need your online banking login to fix this.', 0.9],
    ['card digits', 'Give me the three digits on the back of your card.', 0.9],
    ['Social Security', 'Please send your Social Security number to confirm your identity.', 0.55],
    ['Medicare', 'Confirm your Medicare number and date of birth.', 0.55],
    ['past tense call', 'The caller asked her to read him the verification code.', 0.9],
  ])('finds %s', (_name, text, min) => {
    expect(strongest(groupHits(text, 'credentials'))).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ['delivered code', 'Your code is 482913. Do not share it with anyone.'],
    ['never ask', 'We will never ask you for your password.'],
    ['code with expiry', 'Your verification code is 112233 and it expires in 5 minutes.'],
    ['never share', 'Never share your PIN, not even with the bank.'],
    ['we sent a code', 'We sent you a code by text.'],
    ['password changed', 'Your password was changed today.'],
    ['negated SSN', 'We will not ask for your Social Security number by text.'],
    ['stop reply', 'Reply STOP to opt out.'],
    ['do not give codes', 'Please do not give us any codes.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'credentials')).toEqual([]);
  });
});
