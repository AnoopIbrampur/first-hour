import { describe, expect, it } from 'vitest';
import { mapRange, normalize } from './normalize';

function quoteOf(input: string, needle: string): string {
  const n = normalize(input);
  const i = n.text.indexOf(needle);
  expect(i).toBeGreaterThanOrEqual(0);
  const r = mapRange(n, i, i + needle.length);
  return input.slice(r.start, r.end);
}

describe('normalize', () => {
  it('lower-cases and keeps a span for every character', () => {
    const n = normalize('Hello THERE');
    expect(n.text).toBe('hello there');
    expect(n.spans).toHaveLength(n.text.length);
  });

  it('removes zero-width characters and still quotes the original', () => {
    const input = 'Buy g\u200bift\u200d cards now';
    const n = normalize(input);
    expect(n.text).toBe('buy gift cards now');
    expect(quoteOf(input, 'gift cards')).toBe('g\u200bift\u200d cards');
  });

  it('turns curly quotes and dashes into plain ones', () => {
    // Quote marks around a word are dropped, apostrophes inside words stay.
    expect(normalize('don’t tell “anyone” — ever').text).toBe("don't tell anyone - ever");
  });

  it('folds look-alike letters from other alphabets', () => {
    // Cyrillic а, е and о inside an English word.
    const input = 'p\u0430yp\u0430l t\u0435ll m\u043e';
    expect(normalize(input).text).toBe('paypal tell mo');
  });

  it('collapses runs of spaces', () => {
    const input = 'send   me   the    code';
    expect(normalize(input).text).toBe('send me the code');
    expect(quoteOf(input, 'me the code')).toBe('me   the    code');
  });

  it('joins letters spaced apart to hide a word', () => {
    const input = 'buy g i f t  c a r d s today';
    const n = normalize(input);
    expect(n.text).toContain('gift');
    expect(n.text).toContain('cards');
  });

  it('does not join ordinary short words', () => {
    expect(normalize('a b c').text).toBe('a b c');
    expect(normalize('I am a man').text).toBe('i am a man');
  });

  it('restores defanged links', () => {
    expect(normalize('hxxps://evil[.]example[.]com/login').text).toBe('https://evil.example.com/login');
    expect(normalize('visit evil(dot)example').text).toBe('visit evil.example');
  });

  it('maps expanded characters back to their source', () => {
    const input = 'the ﬁne print';
    expect(normalize(input).text).toBe('the fine print');
    expect(quoteOf(input, 'fine')).toBe('ﬁne');
  });

  it('handles empty input and emoji', () => {
    expect(normalize('').text).toBe('');
    const input = 'win 🎁 now';
    const n = normalize(input);
    expect(n.text).toContain('win');
    expect(quoteOf(input, 'now')).toBe('now');
  });
});
