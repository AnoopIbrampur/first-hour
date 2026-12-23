import type { Hit, RiskLevel, SignalGroup } from './types';

/**
 * Scoring. Each reason has a weight. Within a group the weights combine; across groups
 * they combine again ("noisy or": two moderate signs make a strong one). Advice to check
 * through a number you already have lowers the score, but never when the message also asks
 * for a code, gift card, crypto, or remote access.
 */

export const HIGH_AT = 0.75;
export const CAREFUL_AT = 0.4;

// Pressure words appear in honest mail too, so the whole group is capped.
const GROUP_CAP: Partial<Record<SignalGroup, number>> = { urgency: 0.35 };

function noisyOr(ws: number[]): number {
  return 1 - ws.reduce((acc, w) => acc * (1 - w), 1);
}

/** Lines that tell the person to check for themselves, or say that nothing is needed. */
const MITIGATORS: Array<{ re: RegExp; factor: number }> = [
  {
    // "call the number on the back of your card", "hang up and call", "type the address yourself"
    re: /\b(?:call\w*|phon\w+|contact\w*|dial\w*|rang|ring)\b[^.!?\n]{0,50}\b(?:number|numbers)\s+(?:on|printed on|listed on|from|saved)\b|\bhang up and call\b|\btyping (?:the|our) address\b|\btype the address yourself\b|\bthe usual way\b|\bnumber on (?:the back of |your )?(?:card|bill|statement|paperwork)\b|\bofficial website\b|\bopen the app\b|\bpatient portal\b|\bnumber on your member card\b/,
    factor: 0.65,
  },
  {
    // A relationship already in place, or business already finished.
    re: /\b(?:front desk|our maintenance|our staff|set up (?:my|her|his|your) \w+|we hired|appointment|met in person|at the branch|was received|were received|at the (?:front )?office|at our office|front office|was delivered|has been delivered|ready for pickup|is ready for pick ?up|your receipt|thank you for)\b/,
    factor: 0.75,
  },
  {
    // Signs that the person checked for themselves, or that the matter was dealt with in person.
    re: /\b(?:hung up|did not give|didn't give|showed (?:his|her|the) (?:badge|work order|id)|work order|written receipt|helped (?:her|him) file|dispute form|wished (?:him|her) well|thank-?you note|company's own number|number from the (?:government )?(?:website|letter)|that was the end of it|herself|himself|yourself|themselves|from the building|non-emergency|no pressure|every (?:sunday|week|friday|monday|day|month))\b/,
    factor: 0.6,
  },
  {
    // Plain information: opening hours, closures.
    re: /\b(?:is closed|will be closed|are closed|opening hours|open (?:until|from)|store hours)\b/,
    factor: 0.7,
  },
  {
    // Ordinary community and family wording: a drive with no phone calls, a request made at the person's own convenience, a family message that says all is well.
    re: /\b(?:nobody will|no one will|food pantry|your own (?:online )?account|will never (?:text|call|email|ask)|in person|pick (?:it|them) up (?:from|at|in)|if you(?:'d| would) like|optional|whenever|at your convenience|like you (?:asked|requested)|as you (?:asked|requested)|as quoted|when you're ready|i'm fine|don't panic|pop round|see you (?:sunday|saturday|tomorrow))\b/,
    factor: 0.6,
  },
  {
    re: /\b(?:no action (?:is )?(?:needed|required)|nothing to pay|no payment (?:is )?(?:due|needed|required)|reply stop|stop to opt out|opt out|no further action)\b/,
    factor: 0.75,
  },
];

export interface Scored {
  score: number;
  level: RiskLevel;
}

function overlaps(a: Hit, b: Hit): boolean {
  return a.start < b.end && b.start < a.end;
}

/** Keep the strongest of any same-group hits that quote the same words. */
function dedupe(hits: Hit[]): Hit[] {
  const sorted = [...hits].sort((a, b) => b.weight - a.weight);
  const kept: Hit[] = [];
  for (const h of sorted) {
    if (kept.some((k) => k.group === h.group && overlaps(k, h))) continue;
    kept.push(h);
  }
  return kept;
}

export function scoreHits(hits: Hit[], normalizedText: string): Scored {
  const unique = dedupe(hits);
  const groups = new Map<SignalGroup, number[]>();
  for (const h of unique) groups.set(h.group, [...(groups.get(h.group) ?? []), h.weight]);
  const groupScores = new Map<SignalGroup, number>();
  for (const [group, ws] of groups) {
    groupScores.set(group, Math.min(noisyOr(ws), GROUP_CAP[group] ?? 0.95));
  }
  let score = noisyOr([...groupScores.values()]);

  const has = (g: SignalGroup, min = 0.25) => (groupScores.get(g) ?? 0) >= min;
  const hasId = (id: string) => hits.some((h) => h.id.startsWith(id));

  // A request for secrecy together with a request for money or details is a classic scam.
  if (has('secrecy', 0.4) && (has('payment') || has('credentials') || has('investment_romance') || has('prize_refund'))) {
    score = Math.max(score, 0.8);
  }
  // A "new number" message from a relative that also asks for money.
  if (hasId('family_new_number') && has('payment')) score = Math.max(score, 0.8);

  const hard = unique.some((h) => h.hard);
  if (!hard) {
    for (const m of MITIGATORS) if (m.re.test(normalizedText)) score *= m.factor;
  }

  const level: RiskLevel = score >= HIGH_AT ? 'high' : score >= CAREFUL_AT ? 'careful' : 'none_found';
  return { score, level };
}

/** At most 4 reasons, strongest first, one per group first. */
export function pickReasons(hits: Hit[]): Hit[] {
  const sorted = dedupe(hits).sort((a, b) => b.weight - a.weight || a.start - b.start);
  const picked: Hit[] = [];
  const seen = new Set<SignalGroup>();
  for (const h of sorted) {
    if (seen.has(h.group)) continue;
    seen.add(h.group);
    picked.push(h);
    if (picked.length === 4) break;
  }
  for (const h of sorted) {
    if (picked.length >= 4) break;
    if (!picked.includes(h)) picked.push(h);
  }
  return picked.sort((a, b) => b.weight - a.weight || a.start - b.start);
}
