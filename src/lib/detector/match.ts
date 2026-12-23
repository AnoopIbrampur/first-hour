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

// Sentences that warn about scams are about scams, not part of one: "Scam alert: someone is
// calling residents pretending to be the bank and asking them to take out cash."
const WARNING =
  /\b(?:scam alert|calls all the time|people (?:being |getting |who are )?told to|scammers?|crooks?|con artists?|fraudsters?|beware|is a fake|going around|crime prevention|warn(?:s|ed|ing)? (?:residents|people|everyone|us|them)|remind(?:s|ed|ing)? (?:residents|people|everyone|him|her|them))\b|\bnever (?:give|let|pay|share|tell)\b/;
// Concepts span whole sentences, so a promise like "we will never ask you to..." also counts.
const PROMISE = /\bnever\s+ask\w*|\b(?:will|would|we)\s+never\b/;

// An imperative that asks the reader to do something, right after a comma, colon or the start
// of a sentence ("Due to scammers, buy two gift cards"). "Never give ..." is not one.
const DIRECT_REQUEST =
  /(?:^|[,:;]\s*|\b(?:so|then|and|now|please)\s+)(?<!never )(?<!not )(?<!n't )(?:move|buy|read|send|pay|give|share|wire|click|install|download|call|transfer|withdraw|forward|text|open|take|bring|put|deposit|tell|hand|purchase|go|enter)\b(?:\s+(?:me|us|him|the|your|my|two|three|a|an|all|some|this|that|it|\d)\b|\s+(?:\w+\s+){0,2}(?:money|savings|cards?|code|codes|numbers?|cash|gift|funds|password|link|here)\b)/;
// Words that show the request is being described, not made to the reader.
const REPORTED =
  /\b(?:told|telling|tells|tell (?:residents|people|them|you not)|asking (?:them|residents|people|you not)|asked|ask (?:them|residents|people|you)|instructs?|instructing|claiming|claim|saying|says they|pretend\w*|pose|posing|residents|callers|criminals|may ask|might ask|will ask|often|never|do not|don't|please do not|dont|not to)\b/;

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
  // A sentence is a warning only when the request itself is reported or refused. "Beware of
  // scammers: read me the code" is a request with a warning word in it.
  if (DIRECT_REQUEST.test(sentence) && !REPORTED.test(sentence)) return false;
  return WARNING.test(sentence) || (extended && PROMISE.test(sentence));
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
