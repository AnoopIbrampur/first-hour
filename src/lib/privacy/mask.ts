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
  long: '[long number hidden]',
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
  `\\b[1-9][${ALPHA}][${ALPHA}\\d]\\d[ -]?[${ALPHA}][${ALPHA}\\d]\\d[ -]?[${ALPHA}]{2}\\d{2}\\b`,
  'gi',
);
const CARD = /\b(?:\d[ -]?){12,18}\d\b/g;
const CARD_GROUPED = /\b\d{4}([ .-])\d{4}\1\d{4}\1\d{4}\b/g;
const SSN_FORMATTED = /\b\d{3}[-. ]\d{2}[-. ]\d{4}\b/g;
const SSN_BARE = /(?<![\d$.,+])\d{9}(?!\d|[,.]\d)/g;
const LONG_NUMBER = /(?<![\d$.,+])\d{10,}(?!\d|[,.]\d)/g;
const SSN_NEAR_WORD =
  /\b((?:social(?: security)?|ssn)\b[^\d\n]{0,30}?)(\d{3}[-. ]?\d{2}[-. ]?\d{4}|\d{3}[-. ]?\d{3}[-. ]?\d{3})\b(?![-\d])/gi;
const ACCOUNT = /\b((?:account|acct|routing|checking|savings)\b[^\d\n]{0,15}?)(\d(?:[ -]?\d){6,16})\b(?![-\d])/gi;
const PHONE_SHAPE = /^\d{3}[- ]\d{3}[- ]\d{4}$/;
// A code is digits (with single spaces or dashes inside), or letters and digits joined by dashes.
const CODE_VALUE =
  '(?:(?:\\d[ -]?){3,9}\\d|(?=[A-Za-z0-9-]{4,}(?![\\w-]))(?=[A-Za-z-]*\\d)[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*)';
const CODE_AFTER_WORD = new RegExp(
  `(?<!\\b(?:zip|postal|area|country|promo|discount|coupon)\\s)\\b((?:code|pin|passcode|otp)\\b[^\\d\\n]{0,25}?)(${CODE_VALUE})(?![\\d]|[-/]\\d)`,
  'gi',
);
const CODE_WITH_VERB = new RegExp(
  `(?<!\\b(?:zip|postal|area|country|promo|discount|coupon)\\s)\\b((?:code|pin|passcode|otp)\\b[^\\d\\n]{0,50}?\\b(?:was|is|were)\\s+)(${CODE_VALUE})(?![\\d]|[-/]\\d)`,
  'gi',
);
const READ_OUT = /\b(read\s+(?:him|her|them|it|out|off)\s+)(\d{4,8})\b(?![-/\d])/gi;
const CVV = /\b((?:cvv2?|cvc|csc|security code)\b[^\d\n]{0,10}?)(\d{3,4})\b(?![-\d])/gi;
// Numbers that follow these words are labels, not secrets. They are set aside while masking.
const REFERENCE =
  /\b((?:tracking|case|confirmation|reference|ref|report)\b(?:\s+(?:number|no\.?|num|#|id))?\s*[:#]?\s*)([A-Z0-9-]*\d[A-Z0-9-]*(?:[ ]\d{3,6}){0,4})(?![\w-])/gi;
const CODE_BEFORE_WORD =
  /\b(\d{4,8})\b(?=\s+(?:is|as|was)\s+(?:my|your|the)\s+(?:[A-Za-z-]+\s+){0,2}(?:code|pin|passcode|otp)\b)/gi;
const GIFT_CODE = new RegExp(
  `\\b((?:pin|claim code|redemption code|gift card)\\b[^\\n]{0,50}?\\b(?:is|was|are)\\b[\\s:]*|(?:pin|claim code|redemption code)\\s*[:=#]\\s*)(${CODE_VALUE})(?![\\w-])`,
  'gi',
);
const PASSWORD =
  /\b(passwords?|passphrase)\b(\s*[,:=]?\s*(?:(?:is|was|are)\s+)?(?:my\s+(?=\S))?)([^\s]+?)(?=[.,;!?]*(?:\s|$))((?:\s\d{1,6}(?!\d))?)/gi;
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

  const kept: string[] = [];
  let out = text.replace(REFERENCE, (_m, lead: string, num: string) => `${lead}\uE000${kept.push(num) - 1}\uE000`);
  out = out.replace(CARD, (m) => {
    const digits = m.replace(/\D/g, '');
    return digits.length >= 13 && digits.length <= 19 && luhnValid(digits) ? hit('card', HIDDEN.card) : m;
  });
  out = out.replace(CARD_GROUPED, () => hit('card', HIDDEN.card));
  out = out.replace(SSN_FORMATTED, () => hit('ssn', HIDDEN.ssn));
  out = out.replace(MBI, () => hit('account', HIDDEN.medicare));
  out = out.replace(SSN_NEAR_WORD, (_m, lead: string) => lead + hit('ssn', HIDDEN.ssn));
  out = out.replace(ACCOUNT, (m, lead: string, digits: string) =>
    PHONE_SHAPE.test(digits) ? m : lead + hit('account', HIDDEN.account),
  );
  out = out.replace(SSN_BARE, () => hit('ssn', HIDDEN.ssn));
  out = out.replace(LONG_NUMBER, (m) =>
    (m.length === 10 && /^[2-9]/.test(m)) || (m.length === 11 && /^1[2-9]/.test(m)) ? m : hit('account', HIDDEN.long),
  );
  out = out.replace(GIFT_CODE, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(CODE_AFTER_WORD, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(CODE_WITH_VERB, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(READ_OUT, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(CVV, (_m, lead: string) => lead + hit('code', HIDDEN.code));
  out = out.replace(CODE_BEFORE_WORD, () => hit('code', HIDDEN.code));
  out = out.replace(PASSWORD, (m, word: string, glue: string, value: string) => {
    if (value.startsWith('[') || NOT_A_PASSWORD.has(value.toLowerCase())) return m;
    // Without "is", "was" or a colon, only something that looks like a password counts.
    const explicit = /[:=]|\b(?:is|was|are)\b/i.test(glue);
    if (!explicit && !/[\d\p{Lu}]|[^\p{L}\d]/u.test(value)) return m;
    return word + glue + hit('password', HIDDEN.password);
  });

  out = out.replace(/\uE000(\d+)\uE000/g, (_m, i: string) => kept[Number(i)] ?? '');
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
