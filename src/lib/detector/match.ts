import { mapRange, type Normalized } from './normalize';
import type { Hit, InputKind, Signal } from './types';

// Where a clause starts: after . ! ? ; : or a new line, or after a comma that begins a new
// instruction ("I can't talk, send me the code"), or at "but".
const CLAUSE_BREAK =
  /[.!?;:](?!\d)|\n|,\s*(?=(?:please|just|now|so|then|but|instead|however|and then|can you|could you|will you|send|read|tell|buy|pay|go|enter|reply|install|download|wire|deposit|transfer|confirm|verify)\b)|,\s*and\s+(?=(?:she|he|they|i|we|it|then|the|you)\b)|\band\s+(?=(?:ask|want|need|tell|told|beg|demand|insist)\w*\b|said\b|says\b|could\b|can\b|would\b|will\b)|\b(?:but|however|instead|although|unless)\b/g;

// How far back a negator reaches. Beyond this it is a different thought.
const NEGATION_REACH = 60;
const NEGATOR = /\b(?:never|not|no|nothing|none|no one|nobody|cannot|dont|wont|without)\b|n't\b/;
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
  const clause = scan.slice(clauseStart, start - from).replace(NOT_REALLY_NEGATION, ' ').slice(-NEGATION_REACH);
  if (NEGATOR.test(clause)) return true;
  // "Gift cards are never needed."
  const after = text.slice(end, end + 45);
  return /^[^.!?;\n]{0,25}?\b(?:is|are|will be)\s+(?:never|not)\b/.test(after);
}

// Concepts span whole sentences, so a promise like "we will never ask you to..." also counts.
const PROMISE = /\bnever\s+ask\w*|\b(?:will|would|we)\s+never\b/;

// A request made to the reader: an imperative right after a comma, colon, "so" or the start of
// the sentence ("Due to scammers, buy two gift cards", "To stop the crooks, install AnyDesk"),
// with any object. "Never give ..." is not one. "but me", "except our officer" also count.
const DIRECT_REQUEST =
  /(?:^|[,:;]\s*|\b(?:so|then|and|now|please)\s+)(?<!never )(?<!not )(?<!n't )(?:move|buy|read|send|pay|give|share|wire|click|install|download|call|transfer|withdraw|forward|text|open|take|bring|put|deposit|tell|hand|purchase|go|enter|let|log|type|allow|connect|scan|confirm|verify|update|reply|respond|provide|key)\b\s+(?!(?:not|no|never|or|and|transfers?|payments?|to)\b)\S/;
// "Our security team needs you to move the balance": the sender says what they need from the reader.
const WE_NEED =
  /\b(?:we|i|our\s+\w+(?:\s+\w+)?|my\s+\w+)\s+(?:need|needs|want|wants|require|requires|will\s+need|must\s+ask|ask|asks)\s+(?:you\s+)?to\s+(?:move|buy|read|send|pay|give|share|wire|click|install|download|call|transfer|withdraw|forward|text|open|take|bring|put|deposit|tell|hand|purchase|go|enter|let|log|type|allow|connect|scan|confirm|verify|update|reply|respond|provide|key)\b/;
const EXCEPT_ME = /\b(?:but|except|other than|apart from)\s+(?:me|us|our\s+\w+|my\s+\w+|this\s+\w+)\b/;
// Positive evidence that THIS request is being described or refused, not made: a third party
// is the one asking, or the request is conditional ("if someone asks you to ... hang up").
const THIRD_PARTY_ASKS =
  /\b(?:scammers|crooks|fraudsters|criminals|callers|hackers|thieves|con artists|people|residents)\b[^.!?\n]{0,40}?\b(?:ask|asking|call|calling|text|texting|claim|claiming|pretend\w*|say|saying|tell|telling|try|trying|demand|demanding|pose|posing|target\w*|may|might|often)\b|\b(?:someone|somebody)\s+(?:may|might)\b|\bwho\s+(?:ask|asks|call|calls|text|texts|say|says|claim|claims|pretend|pretends|tell|tells|want|wants|demand|demands|request|requests|insist|insists)\b|\bif\s+(?:someone|anyone|somebody|a\s+caller|you(?:'re|\s+are)?\s+(?:asked|told))\b|\bpretending\s+to\s+be\b/;
// Refused right at the verb.
const REFUSED_BEFORE = /\b(?:never|do not|don't|dont|please do not|should not|must not|not to|no one should)\s+(?:\w+\s+)?$/;

/** The sentence holding text[start, end), at most 120 characters either side. An "exclude" word in a different sentence does not count. */
export function sentenceAround(text: string, start: number, end: number): string {
  let a = start;
  const lo = Math.max(0, start - 120);
  while (a > lo && !/[.!?\n]/.test(text[a - 1] ?? '')) a--;
  let b = end;
  const hi = Math.min(text.length, end + 120);
  while (b < hi && !/[.!?\n]/.test(text[b] ?? '')) b++;
  return text.slice(a, b);
}

/** True when the sentence holding text[start, end) is a warning about scams. */
export function inWarning(text: string, start: number, end: number, extended = false): boolean {
  let a = start;
  const lo = Math.max(0, start - 400);
  while (a > lo && !/[.!?\n]/.test(text[a - 1] ?? '')) a--;
  let b = end;
  const hi = Math.min(text.length, end + 400);
  while (b < hi && !/[.!?\n]/.test(text[b] ?? '')) b++;
  const sentence = text.slice(a, b);
  // Warning words alone switch nothing off. A sentence is a warning only when it also shows that
  // the request is described or refused (a third party asks, "if someone asks", "never ...")
  // and the reader is not asked to do anything directly elsewhere in it.
  if (DIRECT_REQUEST.test(sentence) || EXCEPT_ME.test(sentence) || WE_NEED.test(sentence)) return false;
  const evidence = THIRD_PARTY_ASKS.test(sentence) || REFUSED_BEFORE.test(text.slice(Math.max(0, start - 30), start)) || (extended && PROMISE.test(sentence));
  return evidence;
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
      if (inWarning(n.text, start, end)) continue;
      if (sig.exclude && sig.exclude.test(sentenceAround(n.text, start, end))) continue;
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
