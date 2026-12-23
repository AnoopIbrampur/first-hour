import { describe, expect, it } from 'vitest';
import { tidyText } from './tidy';

describe('tidyText', () => {
  it('joins wrapped lines and keeps paragraphs apart', () => {
    expect(tidyText('Your package is\nheld at the depot.\n\nPay a small fee\nto release it.')).toBe(
      'Your package is held at the depot.\n\nPay a small fee to release it.',
    );
  });
  it('keeps a URL whole across a line break', () => {
    expect(tidyText('Pay now at https://usps-help.example.com/\npay?id=123 today')).toBe(
      'Pay now at https://usps-help.example.com/pay?id=123 today',
    );
    expect(tidyText('Go to www.example.com/track\n-order/55')).toBe('Go to www.example.com/track-order/55');
  });
  it('does not glue a sentence after a URL', () => {
    expect(tidyText('Open https://a.example.com\nThen call us')).toBe('Open https://a.example.com Then call us');
  });
  it('drops status bar lines only at the very top', () => {
    expect(tidyText('9:41\nLTE\n100%\nHello there')).toBe('Hello there');
    expect(tidyText('Hello\n\nWe wrote\nand sent\n\nCode 9:41\n\n100%')).toBe(
      'Hello\n\nWe wrote and sent\n\nCode 9:41\n\n100%',
    );
  });
  it('normalises spaces and line endings', () => {
    expect(tidyText('a   b\r\nc\r\n')).toBe('a b c');
  });
  it('returns empty for empty input', () => {
    expect(tidyText('  \n\n ')).toBe('');
  });
});
