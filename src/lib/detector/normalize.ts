/**
 * Normalization with an offset map. The rules run on a simplified copy of the text
 * (lower case, straight quotes, no hidden characters, look-alike letters folded,
 * defanged links restored). Every character of the copy remembers which characters of
 * the original it came from, so a quote can always be cut from the original.
 */

export type Span = readonly [number, number];

export interface Normalized {
  original: string;
  text: string;
  /** spans[i] is the [start, end) range in `original` that produced text[i]. */
  spans: readonly Span[];
}

// Letters from other alphabets that look like Latin letters.
const HOMOGLYPHS: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', і: 'i', ј: 'j', ѕ: 's', һ: 'h',
  ԁ: 'd', ӏ: 'l', ԛ: 'q', ԝ: 'w', ɡ: 'g', ɑ: 'a', ı: 'i', ο: 'o', ν: 'v', α: 'a', ε: 'e',
  ι: 'i', κ: 'k', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ᴏ: 'o', ⅼ: 'l', ǀ: 'l', օ: 'o', ս: 'u',
};

// Zero-width and formatting characters people use to break up words.
const IGNORABLE_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x00ad, 0x00ad], [0x034f, 0x034f], [0x061c, 0x061c], [0x115f, 0x1160], [0x17b4, 0x17b5],
  [0x180b, 0x180e], [0x200b, 0x200f], [0x202a, 0x202e], [0x2060, 0x206f], [0x3164, 0x3164],
  [0xfe00, 0xfe0f], [0xfeff, 0xfeff], [0xffa0, 0xffa0],
];
const COMBINING_MARK = /^\p{M}$/u;

function isIgnorable(c: string): boolean {
  const code = c.codePointAt(0) ?? 0;
  return IGNORABLE_RANGES.some(([lo, hi]) => code >= lo && code <= hi) || COMBINING_MARK.test(c);
}
const QUOTES: Record<string, string> = { '‘': "'", '’': "'", '‚': "'", '‛': "'", 'ʼ': "'", '`': "'", '´': "'", '“': '"', '”': '"', '„': '"', '–': '-', '—': '-', '−': '-', '‐': '-', '‑': '-' };

export function normalize(original: string): Normalized {
  let text = '';
  const spans: Span[] = [];
  for (let i = 0; i < original.length; ) {
    const cp = original.codePointAt(i) ?? 0;
    const ch = String.fromCodePoint(cp);
    const end = i + ch.length;
    for (const c0 of ch.normalize('NFKD')) {
      if (isIgnorable(c0) || c0 === '\r') continue;
      let c = c0;
      if (c === '\n' || c === '\u2028' || c === '\u2029') c = '\n';
      else if (/\s/u.test(c)) c = ' ';
      c = QUOTES[c] ?? c;
      c = c.toLowerCase();
      for (const d of c) {
        const folded = HOMOGLYPHS[d] ?? d;
        text += folded;
        for (let k = 0; k < folded.length; k++) spans.push([i, end]);
      }
    }
    i = end;
  }
  let n: Normalized = { original, text, spans };
  // Quote marks around a word ('manager') get in the way of phrases; apostrophes inside words stay.
  n = rewrite(n, /(?<=^|\s|[([])['"]|['"](?=$|\s|[.,;:!?)\]])/g, () => ' ');
  n = rewrite(n, / {2,}/g, () => ' ');
  n = collapseSpacedLetters(n);
  n = restoreDefanged(n);
  return n;
}

/** Copy spans[from, to) into out without spreading (a spread of a long array overflows the stack). */
function pushAll(out: Span[], src: readonly Span[], from: number, to: number = src.length): void {
  for (let i = from; i < to && i < src.length; i++) out.push(src[i] as Span);
}

/** Replace each match with a string; the new characters map to the whole old match. */
function rewrite(n: Normalized, re: RegExp, replace: (m: RegExpMatchArray) => string): Normalized {
  let text = '';
  const spans: Span[] = [];
  let last = 0;
  for (const m of n.text.matchAll(re)) {
    const idx = m.index;
    const len = m[0].length;
    if (len === 0) continue;
    text += n.text.slice(last, idx);
    pushAll(spans, n.spans, last, idx);
    const r = replace(m);
    const first = n.spans[idx];
    const lastSpan = n.spans[idx + len - 1];
    if (first && lastSpan) for (let k = 0; k < r.length; k++) spans.push([first[0], lastSpan[1]]);
    text += r;
    last = idx + len;
  }
  text += n.text.slice(last);
  pushAll(spans, n.spans, last);
  return { original: n.original, text, spans };
}

/** "g i f t  c a r d" and "g.i.f.t" become "giftcard"-style runs; each letter keeps its own span. */
function collapseSpacedLetters(n: Normalized): Normalized {
  const re = /(?<![a-z0-9])(?:[a-z][ .\-_*]){3,}[a-z](?![a-z0-9])/g;
  let text = '';
  const spans: Span[] = [];
  let last = 0;
  for (const m of n.text.matchAll(re)) {
    const idx = m.index;
    text += n.text.slice(last, idx);
    pushAll(spans, n.spans, last, idx);
    for (let k = 0; k < m[0].length; k++) {
      const c = m[0][k] ?? '';
      const sp = n.spans[idx + k];
      if (/[a-z]/.test(c) && sp) {
        text += c;
        spans.push(sp);
      }
    }
    last = idx + m[0].length;
  }
  text += n.text.slice(last);
  pushAll(spans, n.spans, last);
  return { original: n.original, text, spans };
}

/** hxxp, [.] and friends: undo the tricks people use to defang links. */
function restoreDefanged(n: Normalized): Normalized {
  let r = rewrite(n, /\bhxxp(s?)(?=:|\[:\]|\[:\/\/\])/g, (m) => `http${m[1] ?? ''}`);
  r = rewrite(r, /\[:\/\/\]|\[:\]/g, (m) => (m[0].length === 5 ? '://' : ':'));
  r = rewrite(r, /\[\.\]|\(\.\)|\{\.\}|\[dot\]|\(dot\)|\{dot\}/g, () => '.');
  return r;
}

/** Cut the original text that produced text[start, end). Trims spaces first. */
export function mapRange(n: Normalized, start: number, end: number): { start: number; end: number } {
  let s = start;
  let e = end;
  while (s < e && n.text[s] === ' ') s++;
  while (e > s && n.text[e - 1] === ' ') e--;
  const first = n.spans[s];
  const last = n.spans[e - 1];
  if (!first || !last) return { start: 0, end: 0 };
  return { start: first[0], end: last[1] };
}

export const MAX_QUOTE = 220;

/**
 * A quote for a span of the original text. A long span ends at a word with "…" and start/end
 * describe exactly the words shown, so the quote is the original text plus the ellipsis.
 */
export function quoteFor(original: string, start: number, end: number): { quote: string; start: number; end: number } {
  if (end - start <= MAX_QUOTE) return { quote: original.slice(start, end), start, end };
  let cut = start + MAX_QUOTE;
  const space = original.lastIndexOf(' ', cut);
  if (space > start + 40) cut = space;
  const shown = original.slice(start, cut).trimEnd();
  return { quote: `${shown}…`, start, end: start + shown.length };
}
