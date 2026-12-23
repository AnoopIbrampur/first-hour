import { analyzeLinks } from './links';
import { runSignals } from './match';
import { normalize, type Normalized } from './normalize';
import { runConcepts } from './concepts';
import { runDanger } from './danger';
import { runHappened } from './happened';
import { runNet } from './net';
import { allConcepts, allSignals } from './signals';
import type { Hit, InputKind, LinkFinding } from './types';

export const MAX_CHARS = 20_000;

export interface Collected {
  norm: Normalized;
  hits: Hit[];
  links: LinkFinding[];
}

/** Normalize, run every signal table, and analyse links. */
export function collect(text: string, kind: InputKind): Collected {
  const norm = normalize(text);
  const links = analyzeLinks(norm);
  const hits = [...runSignals(norm, allSignals, kind), ...runConcepts(norm, allConcepts, kind), ...runNet(norm), ...runHappened(norm), ...runDanger(norm), ...links.hits];
  return { norm, hits, links: links.findings };
}
