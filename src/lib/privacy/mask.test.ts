import { describe, expect, it } from 'vitest';
import { describeMasked, maskSensitive } from './mask';
import type { MaskKind } from './mask';

const cases: [string, string, string, MaskKind[]][] = [
  ['card with spaces', 'My card is 4111 1111 1111 1111 ok', 'My card is [card number hidden] ok', ['card']],
  ['card with dashes', '4111-1111-1111-1111', '[card number hidden]', ['card']],
  ['card plain', 'card 4111111111111111.', 'card [card number hidden].', ['card']],
  ['amex 15', '3782 822463 10005', '[card number hidden]', ['card']],
  ['ssn dashes', 'ssn 123-45-6789 thanks', 'ssn [Social Security number hidden] thanks', ['ssn']],
  ['ssn spaces', 'It was 123 45 6789', 'It was [Social Security number hidden]', ['ssn']],
  ['ssn nine digits near word', 'my social security number is 123456789.', 'my social security number is [Social Security number hidden].', ['ssn']],
  ['medicare dashes', 'Medicare 1EG4-TE5-MK73 card', 'Medicare [Medicare number hidden] card', ['account']],
  ['medicare plain', '1EG4TE5MK73', '[Medicare number hidden]', ['account']],
  ['account', 'The account number is 123456789012 at the bank', 'The account number is [account number hidden] at the bank', ['account']],
  ['routing', 'routing: 021000021', 'routing: [account number hidden]', ['account']],
  ['code', 'The code is 483920', 'The code is [code hidden]', ['code']],
  ['pin', 'my PIN 4821', 'my PIN [code hidden]', ['code']],
  ['otp', 'OTP: 998877 was sent', 'OTP: [code hidden] was sent', ['code']],
  ['code before word', '483920 is your verification code', '[code hidden] is your verification code', ['code']],
  ['ssn mixed separators', 'It was 123-45 6789', 'It was [Social Security number hidden]', ['ssn']],
  ['bare nine digits', 'order 123456789 shipped', 'order [Social Security number hidden] shipped', ['ssn']],
  ['card grouped, fails Luhn', 'number 1234 5678 9012 3456', 'number [card number hidden]', ['card']],
  ['card grouped with dashes, fails Luhn', '1234-5678-9012-3456', '[card number hidden]', ['card']],
  ['long bare number', 'It was 12345678901234', 'It was [long number hidden]', ['account']],
  ['ten digits not a phone', 'id 1234567890', 'id [long number hidden]', ['account']],
  ['code was the code', '839201 was the code they sent', '[code hidden] was the code they sent', ['code']],
  ['passcode with space', 'passcode 99 1234', 'passcode [code hidden]', ['code']],
  ['code with letter and dash', 'code: G-839201', 'code: [code hidden]', ['code']],
  [
    'gift card pin',
    'the PIN code for the gift card is X7KQ-99AB',
    'the PIN code for the gift card is [code hidden]',
    ['code'],
  ],
  ['claim code', 'claim code: AB12-CD34-EF56', 'claim code: [code hidden]', ['code']],
  ['password is', 'password is hunter2', 'password is [password hidden]', ['password']],
  ['medicare with spaces', '1EG4 TE5 MK73', '[Medicare number hidden]', ['account']],
  ['ssn with dots', '123.45.6789', '[Social Security number hidden]', ['ssn']],
  ['social in three groups', 'my social is 123 456 789', 'my social is [Social Security number hidden]', ['ssn']],
  ['card with dots', '4111.1111.1111.1111', '[card number hidden]', ['card']],
  ['code texted to my phone', 'the code they texted to my phone was 482913', 'the code they texted to my phone was [code hidden]', ['code']],
  ['read him the code', 'I read him 482913', 'I read him [code hidden]', ['code']],
  ['cvv', 'cvv 123', 'cvv [code hidden]', ['code']],
  ['security code', 'security code 123', 'security code [code hidden]', ['code']],
  ['password no glue', 'password Fluffy22', 'password [password hidden]', ['password']],
  ['passwords colon', 'passwords: Fluffy22', 'passwords: [password hidden]', ['password']],
  ['password comma', 'I gave my password, Fluffy22', 'I gave my password, [password hidden]', ['password']],
  ['password was my', 'password was my Fluffy22', 'password was my [password hidden]', ['password']],
  ['password with a space', 'my password is Fluffy 22', 'my password is [password hidden]', ['password']],
  ['short account number', 'my checking account number is 1234567', 'my checking account number is [account number hidden]', ['account']],
  ['pass with a password', 'I told him pass Hunter22', 'I told him pass [password hidden]', ['password']],
  ['pw colon', 'pw: Hunter22', 'pw: [password hidden]', ['password']],
  ['passcode', 'passcode 4821', 'passcode [code hidden]', ['code']],
  ['password colon', 'Password: Tr0ub4dor&3, thanks', 'Password: [password hidden], thanks', ['password']],
];

describe('maskSensitive: masks', () => {
  it.each(cases)('%s', (_n, input, expected, kinds) => {
    const r = maskSensitive(input);
    expect(r.text).toBe(expected);
    expect(r.masked).toEqual(kinds);
    expect(r.count).toBeGreaterThan(0);
  });

  it('reports several kinds and counts', () => {
    const r = maskSensitive('card 4111 1111 1111 1111 and the code is 123456');
    expect(r.masked).toEqual(['card', 'code']);
    expect(r.count).toBe(2);
  });
});

const negatives: [string, string][] = [
  ['toll-free phone', 'Call 1-800-222-1222 now'],
  ['plain phone', 'Call 555-123-4567'],
  ['paren phone', 'Call (212) 555-1234 today'],
  ['phone with plus', 'Call +1 800 555 1212'],
  ['dollar amount', 'They took $1,500.00 and then $12,345,678'],
  ['date', 'On 12/05/2024 at 3pm'],
  ['zip', 'ZIP 10001 and 10001-1234'],
  ['zip code word', 'The zip code is 10001'],
  ['year', 'This was in 2024'],
  ['bare phone', 'Call 8006334227 now'],
  ['bare phone with 1', 'Call 18006334227 now'],
  ['account ending', 'the account ending 1234 was used'],
  ['zip plus four', 'ZIP+4 is 10001-1234'],
  ['dollars and date', 'They took $123456789 on 2024-12-05'],
  ['bus pass number', 'I lost my bus pass 12'],
  ['pass the salt', 'Please pass the salt'],
  ['boarding pass', 'My boarding pass A12 is in my bag'],
  ['password no value', 'I told them the password'],
  ['password is the', 'the password is the problem'],
  ['account word near phone', 'my account is at the bank, call 800-555-1212'],
  ['plain text', 'Hello, I got a message from my bank.'],
  ['international number', 'Call +442079460000 about it'],
  ['international number in the middle', 'He said +4915123456789 was his'],
  ['tracking number', 'tracking 1234 5678 9012 3456'],
  ['tracking number plain', 'tracking number 1Z999AA10123456784'],
  ['case number', 'case number 12345678901'],
  ['confirmation number', 'confirmation 123456789'],
  ['reference number', 'reference: 1234567890'],
  ['ref abbreviation', 'ref 1234567890'],
  ['report number', 'report #20240512345'],
  ['shared the password with him', 'I shared my password with him'],
  ['password reset email', 'I got a password reset email'],
  ['empty', ''],
];

describe('maskSensitive: leaves alone', () => {
  it.each(negatives)('%s', (_n, input) => {
    const r = maskSensitive(input);
    expect(r.text).toBe(input);
    expect(r.count).toBe(0);
    expect(r.masked).toEqual([]);
  });
});

describe('maskSensitive: robustness', () => {
  it('is idempotent', () => {
    for (const [, input] of cases) {
      const once = maskSensitive(input).text;
      const twice = maskSensitive(once);
      expect(twice.text).toBe(once);
      expect(twice.count).toBe(0);
    }
  });

  it('handles 50k characters quickly', () => {
    const inputs = [
      'a'.repeat(50_000),
      '1 '.repeat(25_000),
      '1-'.repeat(25_000),
      'password '.repeat(5_500),
      'account '.repeat(6_000),
      'code 1 '.repeat(7_000),
      ' '.repeat(50_000) + 'password',
      '4111 '.repeat(10_000),
    ];
    for (const input of inputs) {
      const start = performance.now();
      maskSensitive(input);
      expect(performance.now() - start).toBeLessThan(1000);
    }
  });
});

describe('describeMasked', () => {
  it('is empty for nothing', () => {
    expect(describeMasked([])).toBe('');
  });
  it('names one kind', () => {
    expect(describeMasked(['card'])).toBe('We hid what looks like a card number.');
  });
  it('joins two kinds', () => {
    expect(describeMasked(['card', 'code'])).toBe('We hid what looks like a card number and a code.');
  });
  it('joins three kinds and dedupes', () => {
    expect(describeMasked(['card', 'code', 'password', 'card'])).toBe(
      'We hid what looks like a card number, a code and a password.',
    );
  });
});

describe('reference words do not hide private numbers', () => {
  it.each([
    ['Report: 4111 1111 1111 1111', 'Report: [card number hidden]', 'card'],
    ['report 4111111111111111', 'report [card number hidden]', 'card'],
    ['case 123-45-6789', 'case [Social Security number hidden]', 'ssn'],
    ['case 123 45 6789', 'case [Social Security number hidden]', 'ssn'],
    ['ref 123.45.6789', 'ref [Social Security number hidden]', 'ssn'],
  ] as const)('%s', (input, out, kind) => {
    const r = maskSensitive(input);
    expect(r.text).toBe(out);
    expect(r.masked).toContain(kind);
  });

  it('keeps a tracking number that is not a card and a bare nine-digit number', () => {
    expect(maskSensitive('tracking 1234 5678 9012 3456').text).toBe('tracking 1234 5678 9012 3456');
    expect(maskSensitive('case 123456789').text).toBe('case 123456789');
    expect(maskSensitive('Tracking number 1Z999AA10123456784').text).toBe('Tracking number 1Z999AA10123456784');
  });
});

describe('look-alike characters', () => {
  it('hides a card typed with full-width digits', () => {
    const r = maskSensitive('card ４１１１ １１１１ １１１１ １１１１ ok');
    expect(r.text).toBe('card [card number hidden] ok');
  });
  it('hides a Social Security number with special dashes and spaces', () => {
    expect(maskSensitive('ssn 123\u201045\u20116789').text).toBe('ssn [Social Security number hidden]');
    expect(maskSensitive('ssn 123\u00a045\u202f6789').text).toBe('ssn [Social Security number hidden]');
    expect(maskSensitive('123\u201345\u20146789').masked).toEqual(['ssn']);
  });
  it('hides a card split over a line break', () => {
    expect(maskSensitive('card 4111 1111\n1111 1111 end').text).toBe('card [card number hidden] end');
    expect(maskSensitive('card 4111 1111\r\n1111 1111 end').masked).toEqual(['card']);
  });
  it('leaves text that needs no hiding exactly as it was', () => {
    const plain = 'Caf\u00e9\u00a0Room\u20117 \uff11\uff12 \u2014 two\r\nlines\n4111\n';
    expect(maskSensitive(plain).text).toBe(plain);
  });
  it('keeps the original characters around what it hides', () => {
    const r = maskSensitive('Room\u00a07\u2014card 4111 1111 1111 1111\u00a0done');
    expect(r.text).toBe('Room\u00a07\u2014card [card number hidden]\u00a0done');
  });
});
