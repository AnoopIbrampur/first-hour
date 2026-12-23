import { describe, expect, it } from 'vitest';
import { isNegated } from './match';

function negatedAt(text: string, needle: string): boolean {
  const i = text.indexOf(needle);
  expect(i).toBeGreaterThanOrEqual(0);
  return isNegated(text, i, i + needle.length);
}

describe('isNegated', () => {
  it.each([
    ['we will never ask you to pay with gift cards.', 'pay with gift cards'],
    ['please do not share your code.', 'share your code'],
    ["don't give anyone remote access.", 'give anyone remote access'],
    ['we will never call, text or email you asking for your pin.', 'asking for your pin'],
    ['he did not ask for any personal information.', 'ask for any personal information'],
    ['gift cards are never needed.', 'gift cards'],
  ])('treats "%s" as negated', (text, needle) => {
    expect(negatedAt(text, needle)).toBe(true);
  });

  it.each([
    ['i am busy, read me the code.', 'read me the code'],
    ['we will never ask for your password. read me the code now.', 'read me the code'],
    ['do not worry, send me the code.', 'send me the code'],
    ['you cannot talk to anyone. buy gift cards.', 'buy gift cards'],
    ['call now, but buy gift cards first', 'buy gift cards'],
    ['please read me the code.', 'read me the code'],
  ])('keeps "%s" as a request', (text, needle) => {
    expect(negatedAt(text, needle)).toBe(false);
  });

  it('does not treat a decimal point as the end of a clause', () => {
    expect(negatedAt('never pay $1.45 with gift cards', 'gift cards')).toBe(true);
  });
});
