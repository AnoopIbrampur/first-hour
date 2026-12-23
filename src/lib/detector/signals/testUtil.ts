import { collect } from '../engine';
import type { Hit, InputKind, SignalGroup } from '../types';

/** Hits in one group for a piece of text. Used by the per-group test tables. */
export function groupHits(text: string, group: SignalGroup, kind: InputKind = 'message'): Hit[] {
  return collect(text, kind).hits.filter((h) => h.group === group);
}

export function strongest(hits: Hit[]): number {
  return hits.reduce((m, h) => Math.max(m, h.weight), 0);
}
