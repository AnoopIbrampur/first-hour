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
    re: /\b(?:front desk|our maintenance|our staff|set up (?:my|her|his|your) \w+|we hired|appointment|met in person|at the branch|was received|were received|at the (?:front )?office|at our office|front office|was delivered|has been delivered|ready for pickup|is ready for pick ?up|your receipt)\b/,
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
    re: /\b(?:nobody will|no one will|food pantry|your own (?:online )?account|will never (?:text|call|email|ask)|in person|pick (?:it|them) up (?:from|at|in)|if you(?:'d| would) like|optional|like you (?:asked|requested)|as you (?:asked|requested)|as quoted|when you're ready|i'm fine|don't panic|pop round|see you (?:sunday|saturday|tomorrow))\b/,
    factor: 0.6,
  },
  {
    // Ordinary service talk: you asked for it, it is paid or free, you pay at the desk, nothing is needed from you.
    re: /\b(?:you (?:signed up|called|asked|requested|booked|ordered|applied)|(?:i|we) (?:called|rang)\b|already paid|at the desk|no (?:cost|charge)|free of charge|no money (?:is )?needed|(?:don't|do not) need (?:access|anything|money)|just wanted you to know|(?:your|the|next) (?:appointment|visit|fitting|check-?up|delivery)|(?:landlord|building|office|school|clinic|pharmacy|library|church) (?:arranged|booked|sent)|arranged it|show you my (?:id|badge)|should have received|has arrived in your mailbox|collect (?:it |them )?from|i signed|i paid|bring your)\b/,
    factor: 0.7,
  },
  {
    // A person who already checked, refused or was told no payment is due; plain family talk.
    re: /\b(?:(?:i|she|he|we)\s+(?:said|told\s+(?:him|her|them))\s+(?:no|to\s+(?:mail|send|write))|(?:i|she|he|we)\s+(?:phoned|called|rang|asked|checked\s+with|spoke\s+(?:to|with))\b[^.!?\n]{0,40}\b(?:to\s+check|to\s+confirm|and\s+(?:she|he|they|it)\s+(?:said|confirmed))|matched|it(?:'s|\s+is)\s+(?:true|legit|legitimate)|(?:tax\s+preparer|accountant|banker)\s+(?:checked|said)|checked\s+(?:it|with)|nothing\s+is\s+due|available\s+in\s+your\s+(?:online\s+)?account|mailed\s+to\s+you|(?:totally\s+)?fine\s+to\s+say\s+no|no\s+rush|we\s+can\s+talk\s+(?:on|at|tomorrow|sunday))\b/,
    factor: 0.6,
  },
  {
    // Routine notices: money deposited, a card mailed or enclosed, a community event.
    re: /\b(?:was deposited|has been deposited|was mailed|(?:will|should) arrive|enclosed|keep it in your wallet|if this was you|bake sale|bring a friend)\b/,
    factor: 0.7,
  },
  {
    re: /\b(?:no action (?:is )?(?:needed|required)|nothing to pay|no payment (?:is )?(?:due|needed|required)|reply stop|stop to opt out|opt out|no further action)\b/,
    factor: 0.75,
  },
];

/**
 * HIGH needs the OTHER party to ask. When the person called, bought or received the thing
 * themselves, or a known helper (family, staff, a company they phoned) is doing it, the most
 * this can be is "be careful". A threat of harm is never capped.
 */
const OWN_ACTION =
  /\bi(?:'ve| have)?\s+(?:called|rang|phoned|contacted|requested|ordered|bought|purchased|received|signed up|asked for|got)\b|\bi(?:'m| am| will|'ll)\s+(?:help\w*|key|type|enter|set|send(?:ing)?)\b[^.!?\n]{0,40}\b(?:you|myself|it in)\b|\bhelping you\b|\bmyself\b|\b(?:my|our) (?:daughter|son|grandson|granddaughter|niece|nephew|wife|husband|sister|brother|cleaner|nurse|carer|caregiver|neighbou?r)\b[^.!?\n]{0,60}\b(?:called|is sending|sent|is helping|will help|arranged|already paid)\b|\bsent you (?:an?|the)\b/;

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
  const before = score;
  // Calming words can lower a score a little, but only one of them (the strongest), never
  // when a hard request is present, never from "high", and never from "careful" to nothing
  // when a specific sign (not just the wide net) is present. Otherwise a scammer could add
  // "no action needed" to a message to hide it.
  if (!hard && before < HIGH_AT) {
    const factor = Math.min(1, ...MITIGATORS.filter((m) => m.re.test(normalizedText)).map((m) => m.factor));
    score *= factor;
    const specific = unique.some((h) => !h.id.startsWith('net_') && h.weight >= CAREFUL_AT);
    if (specific && before >= CAREFUL_AT && score < CAREFUL_AT) score = CAREFUL_AT;
  }
  // Ordinary context can lower a score, but never a request for payment, codes or access
  // below "be careful".
  const asks = unique.some((h) => h.group === 'payment' || h.group === 'credentials' || h.group === 'remote_access');
  if (asks && before >= CAREFUL_AT && score < CAREFUL_AT) score = CAREFUL_AT;

  // HIGH needs the other party to ask. When the person did the thing themselves, or a known
  // helper did, the most it can be is "be careful". It never applies to a hard sign.
  if (score >= HIGH_AT && !hard && OWN_ACTION.test(normalizedText)) score = Math.min(score, HIGH_AT - 0.01);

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
