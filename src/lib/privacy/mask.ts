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
const CARD = /\b(?:\d[ -]{0,2}){12,18}\d\b/g;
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
// "pass" and "pw" count only with a value that looks like a password: letters and a digit, six or more
// characters. "bus pass 12", "boarding pass A12" and "pass the salt" stay as they are.
const SHORT_PASSWORD =
  /(?<!\b(?:bus|boarding|parking|day|season|free|hall|metro|train|ski|gate|press|back|mountain|toll|rail|transit|backstage|lift)\s)\b(pass|pw|pwd)\b(\s*[,:=]?\s*(?:(?:is|was)\s+)?)(?=[A-Za-z0-9!@#$%^&*_.-]*\d)(?=[A-Za-z0-9!@#$%^&*_.-]*[A-Za-z])([A-Za-z0-9!@#$%^&*_.-]{6,})(?![\w-])/gi;
const NOT_A_PASSWORD = new Set([
  'a', 'an', 'the', 'my', 'not', 'wrong', 'that', 'this', 'it', 'what', 'weak', 'strong', 'too', 'still', 'now', 'same', 'old', 'new',
]);

/** One character of the working text, and what to write out if nothing hides it. */
interface Cell {
  ch: string;
  orig: string;
}

/** Look-alike digits, dashes and spaces become plain ones. One character stays one character. */
function plainChar(c: string): string {
  const code = c.charCodeAt(0);
  if (code >= 0xff10 && code <= 0xff19) return String.fromCharCode(code - 0xff10 + 48);
  if ((code >= 0x2010 && code <= 0x2015) || code === 0x2212 || code === 0xfe63 || code === 0xff0d) return '-';
  if (code === 0xa0 || code === 0x202f || code === 0x2007 || code === 0x2009 || code === 0x2008) return ' ';
  return c;
}

/** Cells for the text. Card groups split over a line break are joined for matching only. */
function toCells(text: string): Cell[] {
  const cells: Cell[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charAt(i);
    cells.push({ ch: plainChar(c), orig: c });
  }
  if (!text.includes('\n')) return cells;
  const joined = cells.map((c) => c.ch).join('');
  for (const m of joined.matchAll(/(?<=\d{4})[ \t]*\r?\n[ \t]*(?=\d{4})/g)) {
    for (let k = m.index; k < m.index + m[0].length; k++) {
      const cell = cells[k];
      if (cell && (cell.ch === '\n' || cell.ch === '\r')) cell.ch = ' ';
    }
  }
  return cells;
}

const toText = (cells: readonly Cell[], key: 'ch' | 'orig') => cells.map((c) => c[key]).join('');

/**
 * Replaces every match. Text before and after the changed part keeps its original characters,
 * so only what is hidden differs from the input.
 */
function sub(cells: Cell[], re: RegExp, replace: (m: RegExpExecArray) => string): Cell[] {
  const text = toText(cells, 'ch');
  re.lastIndex = 0;
  let m = re.exec(text);
  if (m === null) return cells;
  const out: Cell[] = [];
  let last = 0;
  for (; m !== null; m = re.exec(text)) {
    if (m[0] === '') {
      re.lastIndex++;
      continue;
    }
    const whole = m[0];
    const rep = replace(m);
    if (rep === whole) continue;
    const start = m.index;
    let pre = 0;
    while (pre < whole.length && pre < rep.length && whole[pre] === rep[pre]) pre++;
    let post = 0;
    while (
      post < whole.length - pre &&
      post < rep.length - pre &&
      whole[whole.length - 1 - post] === rep[rep.length - 1 - post]
    )
      post++;
    for (let k = last; k < start + pre; k++) out.push(cells[k] as Cell);
    for (const ch of rep.slice(pre, rep.length - post)) out.push({ ch, orig: ch });
    for (let k = start + whole.length - post; k < start + whole.length; k++) out.push(cells[k] as Cell);
    last = start + whole.length;
  }
  for (let k = last; k < cells.length; k++) out.push(cells[k] as Cell);
  return out;
}

const CARD_AT_START = /^(?:\d[ -]{0,2}){12,18}\d\b/;
const SSN_AT_START = /^\d{3}[-. ]\d{2}[-. ]\d{4}\b/;

/** A reference number that is really a card or a formatted Social Security number is not a reference. */
function looksPrivate(rest: string): boolean {
  const card = CARD_AT_START.exec(rest);
  if (card) {
    const digits = card[0].replace(/\D/g, '');
    if (digits.length >= 13 && digits.length <= 19 && luhnValid(digits)) return true;
  }
  return SSN_AT_START.test(rest);
}

export function maskSensitive(text: string): MaskResult {
  const found = new Set<MaskKind>();
  let count = 0;
  const hit = (kind: MaskKind, replacement: string): string => {
    found.add(kind);
    count++;
    return replacement;
  };

  let cells = toCells(text);
  const kept: Cell[][] = [];
  // Reference numbers are set aside while masking. Their original characters come back at the end.
  const referenceText = toText(cells, 'ch');
  const stashed: { start: number; end: number }[] = [];
  REFERENCE.lastIndex = 0;
  for (let m = REFERENCE.exec(referenceText); m !== null; m = REFERENCE.exec(referenceText)) {
    const lead = m[1] ?? '';
    const num = m[2] ?? '';
    const numStart = m.index + lead.length;
    if (looksPrivate(referenceText.slice(numStart))) continue;
    stashed.push({ start: numStart, end: numStart + num.length });
  }
  {
    const out: Cell[] = [];
    let last = 0;
    for (const s of stashed) {
      for (let k = last; k < s.start; k++) out.push(cells[k] as Cell);
      const idx = kept.push(cells.slice(s.start, s.end)) - 1;
      for (const ch of `\uE000${idx}\uE000`) out.push({ ch, orig: ch });
      last = s.end;
    }
    for (let k = last; k < cells.length; k++) out.push(cells[k] as Cell);
    cells = out;
  }

  const g = (m: RegExpExecArray, n: number) => m[n] ?? '';
  cells = sub(cells, CARD, (m) => {
    const digits = m[0].replace(/\D/g, '');
    return digits.length >= 13 && digits.length <= 19 && luhnValid(digits) ? hit('card', HIDDEN.card) : m[0];
  });
  cells = sub(cells, CARD_GROUPED, () => hit('card', HIDDEN.card));
  cells = sub(cells, SSN_FORMATTED, () => hit('ssn', HIDDEN.ssn));
  cells = sub(cells, MBI, () => hit('account', HIDDEN.medicare));
  cells = sub(cells, SSN_NEAR_WORD, (m) => g(m, 1) + hit('ssn', HIDDEN.ssn));
  cells = sub(cells, ACCOUNT, (m) => (PHONE_SHAPE.test(g(m, 2)) ? m[0] : g(m, 1) + hit('account', HIDDEN.account)));
  cells = sub(cells, SSN_BARE, () => hit('ssn', HIDDEN.ssn));
  cells = sub(cells, LONG_NUMBER, (m) =>
    (m[0].length === 10 && /^[2-9]/.test(m[0])) || (m[0].length === 11 && /^1[2-9]/.test(m[0]))
      ? m[0]
      : hit('account', HIDDEN.long),
  );
  cells = sub(cells, GIFT_CODE, (m) => g(m, 1) + hit('code', HIDDEN.code));
  cells = sub(cells, CODE_AFTER_WORD, (m) => g(m, 1) + hit('code', HIDDEN.code));
  cells = sub(cells, CODE_WITH_VERB, (m) => g(m, 1) + hit('code', HIDDEN.code));
  cells = sub(cells, READ_OUT, (m) => g(m, 1) + hit('code', HIDDEN.code));
  cells = sub(cells, CVV, (m) => g(m, 1) + hit('code', HIDDEN.code));
  cells = sub(cells, CODE_BEFORE_WORD, () => hit('code', HIDDEN.code));
  cells = sub(cells, PASSWORD, (m) => {
    const word = g(m, 1);
    const glue = g(m, 2);
    const value = g(m, 3);
    if (m.input[m.index - 1] === '[' || value.startsWith('[') || NOT_A_PASSWORD.has(value.toLowerCase())) return m[0];
    // Without "is", "was" or a colon, only something that looks like a password counts.
    const explicit = /[:=]|\b(?:is|was|are)\b/i.test(glue);
    if (!explicit && !/[\d\p{Lu}]|[^\p{L}\d]/u.test(value)) return m[0];
    return word + glue + hit('password', HIDDEN.password);
  });
  cells = sub(cells, SHORT_PASSWORD, (m) => g(m, 1) + g(m, 2) + hit('password', HIDDEN.password));

  // Put the set-aside reference numbers back, with their original characters.
  if (kept.length === 0) return { text: toText(cells, 'orig'), masked: [...found], count };
  const restored: Cell[] = [];
  for (let k = 0; k < cells.length; k++) {
    const cell = cells[k] as Cell;
    if (cell.ch === '\uE000') {
      let j = k + 1;
      let digits = '';
      while (j < cells.length && /\d/.test((cells[j] as Cell).ch)) digits += (cells[j++] as Cell).ch;
      if (j < cells.length && (cells[j] as Cell).ch === '\uE000' && digits !== '') {
        restored.push(...(kept[Number(digits)] ?? []));
        k = j;
        continue;
      }
    }
    restored.push(cell);
  }
  return { text: toText(restored, 'orig'), masked: [...found], count };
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
