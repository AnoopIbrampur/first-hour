export type MaskKind = 'card' | 'ssn' | 'account' | 'code' | 'password';

export interface MaskResult {
  text: string;
  masked: MaskKind[];
  count: number;
}

const HIDDEN = {
  card: '[card number hidden]',
  ssn: '[Social Security number hidden]',
  medicare: '[Medicare number hidden]',
  account: '[account number hidden]',
  code: '[code hidden]',
  password: '[password hidden]',
} as const;

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

// Medicare Beneficiary Identifier: 11 characters, letters never S, L, O, I, B or Z.
const ALPHA = 'AC-HJKMNP-RT-Y';
const MBI = new RegExp(
  `\\b[1-9][${ALPHA}][${ALPHA}\\d]\\d-?[${ALPHA}][${ALPHA}\\d]\\d-?[${ALPHA}]{2}\\d{2}\\b`,
  'gi',
);
const CARD = /\b(?:\d[ -]?){12,18}\d\b/g;
const SSN_FORMATTED = /\b\d{3}([- ])\d{2}\1\d{4}\b/g;
const SSN_NEAR_WORD = /\b((?:social security|ssn)\b[^\d\n]{0,30}?)(\d{9})\b(?![-\d])/gi;
const ACCOUNT = /\b((?:account|acct|routing|checking|savings)\b[^\d\n]{0,15}?)(\d(?:[ -]?\d){7,16})\b(?![-\d])/gi;
const PHONE_SHAPE = /^\d{3}[- ]\d{3}[- ]\d{4}$/;
const CODE_AFTER_WORD =
  /(?<!\b(?:zip|postal|area|country|promo|discount|coupon)\s)\b((?:code|pin|passcode|otp)\b[^\d\n]{0,25}?)(\d{4,8})\b(?![\d]|[-/]\d)/gi;
const CODE_BEFORE_WORD =
  /\b(\d{4,8})\b(?=\s+(?:is|as)\s+(?:my|your|the)\s+(?:[A-Za-z-]+\s+){0,2}(?:code|pin|passcode|otp)\b)/gi;
const PASSWORD = /\b(password|passphrase)(\s*(?:is|was|:|=)\s*)([^\s]+?)(?=[.,;!?]*(?:\s|$))/gi;
const NOT_A_PASSWORD = new Set([
  'a', 'an', 'the', 'my', 'not', 'wrong', 'that', 'this', 'it', 'what', 'weak', 'strong', 'too', 'still', 'now', 'same', 'old', 'new',
]);

export function maskSensitive(text: string): MaskResult {
  const found = new Set<MaskKind>();
  let count = 0;
  const hit = (kind: MaskKind, replacement: string): string => {
    found.add(kind);
    count++;
    return replacement;
  };

  let out = text;
  out = out.replace(CARD, (m) => {
    const digits = m.replace(/\D/g, '');
    return digits.length >= 13 && digits.length <= 19 && luhnValid(digits) ? hit('card', HIDDEN.card) : m;
  });
  out = out.replace(SSN_FORMATTED, () => hit('ssn', HIDDEN.ssn));
  out = out.replace(MBI, () => hit('account', HIDDEN.medicare));
  out = out.replace(SSN_NEAR_WORD, (_m, lead: string) => lead + hit('ssn', HIDDEN.ssn));
  out = out.replace(ACCOUNT, (m, lead: string, digits: string) =>
    PHONE_SHAPE.test(digits) ? m : lead + hit('account', HIDDEN.account),
  );
  out = out.replace(CODE_AFTER_WORD, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(CODE_BEFORE_WORD, () => hit('code', HIDDEN.code));
  out = out.replace(PASSWORD, (m, word: string, glue: string, value: string) => {
    if (value.startsWith('[') || NOT_A_PASSWORD.has(value.toLowerCase())) return m;
    return word + glue + hit('password', HIDDEN.password);
  });

  return { text: out, masked: [...found], count };
}

const PHRASES: Record<MaskKind, string> = {
  card: 'a card number',
  ssn: 'a Social Security number',
  account: 'an account or Medicare number',
  code: 'a code',
  password: 'a password',
};

/** A plain sentence for the person, such as "We hid what looks like a card number and a code." */
export function describeMasked(kinds: readonly MaskKind[]): string {
  const unique = [...new Set(kinds)].map((k) => PHRASES[k]);
  if (unique.length === 0) return '';
  const list =
    unique.length === 1
      ? unique[0]
      : `${unique.slice(0, -1).join(', ')} and ${unique[unique.length - 1]}`;
  return `We hid what looks like ${list}.`;
}
