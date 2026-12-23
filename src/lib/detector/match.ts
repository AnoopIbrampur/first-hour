import { mapRange, type Normalized } from './normalize';
import type { Hit, InputKind, Signal } from './types';

// Where a clause starts: after . ! ? ; : or a new line, or after a comma that begins a new
// instruction ("I can't talk, send me the code"), or at "but".
const CLAUSE_BREAK =
  /[.!?;:](?!\d)|\n|,\s*(?=(?:please|just|now|so|then|but|instead|however|and then|can you|could you|will you|send|read|tell|buy|pay|go|enter|reply|install|download|wire|deposit|transfer|confirm|verify)\b)|\b(?:but|however|instead|although)\b/g;

const NEGATOR = /\b(?:never|not|no one|nobody|cannot|dont|wont|without)\b|n't\b|\bno need\b/;
// "Do not worry" is reassurance, not a negated request.
const NOT_REALLY_NEGATION = /\b(?:do not|don't|dont) (?:worry|panic|be afraid|hesitate)\b|\bnot only\b|\bno problem\b/g;

/** True when the match sits inside a clause such as "we will never ask you to...". */
export function isNegated(text: string, start: number, end: number): boolean {
  const from = Math.max(0, start - 110);
  // Look a few characters past the start so a comma before "send me" counts as a break.
  const scan = text.slice(from, start + 14);
  let clauseStart = 0;
  for (const m of scan.matchAll(CLAUSE_BREAK)) {
    if (m.index + m[0].length <= start - from) clauseStart = m.index + m[0].length;
  }
  const clause = scan.slice(clauseStart, start - from).replace(NOT_REALLY_NEGATION, ' ');
  if (NEGATOR.test(clause)) return true;
  // "Gift cards are never needed."
  const after = text.slice(end, end + 45);
  return /^[^.!?;\n]{0,25}?\b(?:is|are|will be)\s+(?:never|not)\b/.test(after);
}

/** Run a table of signals over normalized text. At most one hit per signal. */
export function runSignals(n: Normalized, signals: readonly Signal[], kind: InputKind): Hit[] {
  const hits: Hit[] = [];
  for (const sig of signals) {
    if (sig.kind && sig.kind !== kind) continue;
    const hit = firstHit(n, sig);
    if (hit) hits.push(hit);
  }
  return hits;
}

function firstHit(n: Normalized, sig: Signal): Hit | undefined {
  for (const pattern of sig.patterns) {
    for (const m of n.text.matchAll(pattern)) {
      const start = m.index;
      const end = start + m[0].length;
      if (end <= start) continue;
      if (sig.negatable !== false && isNegated(n.text, start, end)) continue;
      if (sig.exclude && sig.exclude.test(n.text.slice(Math.max(0, start - 120), end + 120))) continue;
      const range = mapRange(n, start, end);
      if (range.end <= range.start) continue;
      return {
        id: sig.id,
        group: sig.group,
        title: sig.title,
        explanation: sig.explanation,
        quote: n.original.slice(range.start, range.end),
        start: range.start,
        end: range.end,
        weight: sig.weight,
        hard: sig.hard === true,
      };
    }
  }
  return undefined;
}
