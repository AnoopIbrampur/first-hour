import { inWarning, isNegated } from './match';
import { mapRange, type Normalized } from './normalize';
import type { Hit, InputKind, Signal } from './types';

/**
 * Concept detectors. Instead of one long phrase, a concept lists the ROLES that make up a
 * scam pattern (who, what they ask for, what is handed over...). Each role is a small family
 * of words in every tense. A concept fires when every role appears close together: in one
 * sentence, in two neighbouring sentences, or anywhere in a short text.
 */
export interface Concept extends Omit<Signal, 'patterns'> {
  roles: RegExp[];
  /** sentence: one sentence. pair: a sentence and the next. text: a whole short text. Default pair. */
  scope?: 'sentence' | 'pair' | 'text';
  /** Roles (by index) that must not sit in a negated clause: "never withdraw cash for a caller". */
  checkNegation?: number[];
}

const SHORT_TEXT = 900;

interface Unit {
  start: number;
  end: number;
}

function sentences(text: string): Unit[] {
  const out: Unit[] = [];
  for (const m of text.matchAll(/(?:[^.!?\n]|\.(?=\d))+/g)) {
    if (m[0].trim().length > 0) out.push({ start: m.index, end: m.index + m[0].length });
  }
  return out;
}

function windows(text: string, scope: Concept['scope']): Unit[] {
  const units = sentences(text);
  if (scope === 'text' && text.length <= SHORT_TEXT) return [{ start: 0, end: text.length }];
  if (scope === 'sentence') return units;
  const out: Unit[] = [];
  units.forEach((u, i) => {
    const next = units[i + 1];
    out.push(next ? { start: u.start, end: next.end } : u);
  });
  return out;
}

export function runConcepts(n: Normalized, concepts: readonly Concept[], kind: InputKind): Hit[] {
  const hits: Hit[] = [];
  const cache = new Map<string, Unit[]>();
  for (const c of concepts) {
    if (c.kind && c.kind !== kind) continue;
    const key = c.scope ?? 'pair';
    let wins = cache.get(key);
    if (!wins) {
      wins = windows(n.text, c.scope);
      cache.set(key, wins);
    }
    const hit = firstConceptHit(n, c, wins);
    if (hit) hits.push(hit);
  }
  return hits;
}

function firstConceptHit(n: Normalized, c: Concept, wins: Unit[]): Hit | undefined {
  for (const w of wins) {
    const slice = n.text.slice(w.start, w.end);
    let lo = Infinity;
    let hi = -Infinity;
    let ok = true;
    for (let i = 0; i < c.roles.length && ok; i++) {
      const re = c.roles[i];
      if (!re) continue;
      let found = false;
      for (const m of slice.matchAll(re)) {
        const s = w.start + m.index;
        const e = s + m[0].length;
        if (e <= s) continue;
        if (c.checkNegation?.includes(i) && isNegated(n.text, s, e)) continue;
        lo = Math.min(lo, s);
        hi = Math.max(hi, e);
        found = true;
        break;
      }
      ok = found;
    }
    if (!ok || hi <= lo) continue;
    if (inWarning(n.text, lo, hi, true)) continue;
    if (c.exclude && c.exclude.test(slice)) continue;
    // A long span would quote half the message; keep the opening words of the pattern.
    if (hi - lo > 220) hi = Math.min(hi, lo + 220);
    const range = mapRange(n, lo, hi);
    if (range.end <= range.start) continue;
    return {
      id: c.id,
      group: c.group,
      title: c.title,
      explanation: c.explanation,
      quote: n.original.slice(range.start, range.end),
      start: range.start,
      end: range.end,
      weight: c.weight,
      hard: c.hard === true,
    };
  }
  return undefined;
}
