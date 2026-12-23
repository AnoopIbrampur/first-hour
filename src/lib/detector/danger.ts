import { mapRange, quoteFor, type Normalized } from './normalize';
import type { Hit } from './types';

/**
 * The danger net. Like the wide net for money scams, this uses broad word families instead of
 * exact phrases, because danger is described in many ways.
 *   HARM     a harm word aimed at a person (hurt, break legs, burn, grab, gun, "regret it")
 *   PRESENCE someone at, near or coming to a home (outside, banging, will not leave, following)
 *   FEAR     the person says they are afraid or unsafe, or were threatened
 *   DEMAND   a demand for money or a debt, or a refusal to go away
 * HARM aimed at someone, PRESENCE with a demand, fear or refusal, or a report of being
 * threatened or attacked is high. FEAR alone, or an unknown person at the door alone, is
 * careful. Games, sports, jokes, stories and everyday aches are left alone.
 */

const TARGET = String.raw`(?:you|your|him|her|them|me|my|us|our|his|their|family|kids?|children|grand\w+|wife|husband|daughter|son|house|home|legs?|arms?|bones?|neck|face|fingers?)`;
const HARM = String.raw`(?:hurt|kill|harm|shoot|stab|burn|attack|injure|punish|kidnap|beat|break|smash|ruin|destroy|grab|force|get to|come after|go after|get at|make you pay|make them pay|make her pay|make him pay)`;
const WILL = String.raw`(?:will|would|'ll|'d|can|could|might|may|is going to|are going to|am going to|going to|gonna|shall|have to|had to)`;
// Someone other than the speaker, or "we": the threatening party.
const THEY = String.raw`(?:we|he|she|they|someone|somebody|the (?:man|men|guy|guys|woman|caller|callers|agent|boss|people)|these people|those people|them|you)`;

const THREAT = new RegExp(
  String.raw`\b${THEY}(?:'ll|'d)?\s+${WILL}?\s*(?:(?!(?:not|never|no)\b)\w+\s+){0,3}?${HARM}\w*\s+(?:\w+\s+){0,3}?${TARGET}\b` +
    String.raw`|\b(?:you(?:'ll|\s+will)|you're\s+going\s+to|they(?:'ll|\s+will)|we(?:'ll|\s+will))\s+(?:pay\s+for\s+(?:it|this|that)|regret\s+(?:it|this|that)|be\s+sorry)\b` +
    String.raw`|\b(?:has|have|had|with)\s+(?:a\s+)?(?:gun|guns|knife|knives|weapon|weapons)\b` +
    String.raw`|\bcome\s+and\s+(?:\w+\s+){0,2}?(?:break|hurt|kill|beat|burn)\b` +
    String.raw`|\bwe\s+know\s+(?:your\s+(?:address|house|home|school|work)|where\s+you)\b|\bsomeone\s+will\s+(?:come|show\s+up)\s+(?:to|at|for)\s+(?:you|your)\b`,
  'g',
);
// "He will push her down the stairs", "we will put your husband in the hospital". A modal is required,
// and everyday help (a wheelchair, a swing, a haircut, a hospital stay for tests) is skipped by QUIET and MEDICAL.
const ACT2 = new RegExp(
  String.raw`\b(?:i|we|he|she|they|someone|somebody|the\s+(?:man|men|guy|guys|woman|caller|callers|agent|boss|people)|these\s+people|those\s+people)(?:'ll|'d)?\s+(?:will|would|going\s+to|gonna|'ll|can|could|might|shall)?\s*(?:\w+\s+){0,2}?(?:push|shove|throw|slap|punch|choke|hit|cut|smother|drag|put)\s+(?:\w+\s+){0,3}?(?:(?:you|your|him|her|them|me|my|us|our|his|their)\b(?:\s+\w+){0,2}?\s+(?:down|off|out|in(?:to)?|against|over|through|up)\b|(?:you|him|her|them|me|us)\b(?!\s+(?:a|an|the|some|my|your)\b)|(?:your|my|his|her|their)\s+(?:husband|wife|son|daughter|kids?|children|grand\w+|mother|father|mom|mum|dad|family|brother|sister|face|head|neck|throat))\b`,
  'g',
);
const MEDICAL = /\b(?:doctor|nurse|tests?|observation|surgery|check-?up|scan|physio|therapist|ward|rehab)\b/;
// "He hit me", "pushed me and took my purse": a report of being attacked.
const ATTACKED = new RegExp(
  String.raw`\b(?:he|she|they|someone|somebody|a\s+(?:man|guy|woman|stranger)|the\s+(?:man|guy|woman))\s+(?:\w+\s+)?(?:pushed|shoved|hit|punched|grabbed|slapped|kicked|attacked|choked|robbed|threatened|assaulted)\s+(?:me|us|my)\b|\b(?:is|are|was|were|been)\s+(?:being\s+)?threaten(?:ing|ed)\s+(?:me|us|my|her|him|them)\b|\bthreatened\s+(?:me|us|my|her|him|them)\b|\bmade\s+threats\b|\b(?:threatening|threats?)\s+(?:me|us|my|to)\b`,
  'g',
);
const PRESENCE = new RegExp(
  String.raw`\b(?:coming|come|comes|on\s+(?:his|her|their|my)\s+way|headed|heading)\s+(?:over\s+)?(?:to|at)\s+(?:your|my|her|his|their)\s+(?:house|home|door|place|work|apartment|flat|room)\b|\b(?:banging|pounding|knocking|hammering|kicking|rattling)\s+(?:\w+\s+){0,2}?(?:on|at)\s+(?:my|the|her|his|our)\s+(?:front\s+|back\s+)?(?:door|window|gate)\b|\b(?:outside|at\s+(?:my|the|her|his|our)\s+door|on\s+(?:my|the|her|his|our)\s+(?:porch|doorstep))\b|\b(?:will\s+not|won't|wouldn't|refus\w+\s+to|not)\s+(?:go\s+away|leave)\b|\b(?:followed|follows|following|tailed|tailing|stalking|watching)\s+(?:me|us|her|him|my)\b(?!\s+(?:on|online|back)\b)|\bkeeps?\s+following\b|\bwaiting\s+(?:\w+\s+){0,2}?(?:in|by|near|outside)\s+(?:a|the|my)\s+(?:car|van|truck|street)\b|\btrying\s+to\s+(?:get|break)\s+in\b`,
  'g',
);
const FEAR = new RegExp(
  String.raw`\bi(?:'m|\s+am|\s+feel)\s+(?:so\s+|really\s+|very\s+)?(?:scared|afraid|frightened|terrified)\b(?!\s+(?:of|about)\s+(?:the\s+)?(?:dentist|doctor|flying|heights|spiders|dark|test|exam|storm|thunder\w*|needles?|surgery|snakes|clowns|movie|vet|mice|bugs?|dogs?|cats?))|\b(?:don't|do\s+not|do\s+n't|no\s+longer)\s+feel\s+safe\b|\bfeel\s+unsafe\b|\b(?:frightened|terrified|trapped)\b(?!\s+(?:of|about)\s+(?:the\s+)?(?:dentist|doctor|flying|heights|spiders|dark|storm|thunder\w*))|\bscared\s+(?:he|they|someone|for\s+my\s+life)\b`,
  'g',
);
const DEMAND = /\b(?:owe\w*|pay|paid|money|cash|debt|bring|send|demand\w*|shout\w*|yelling|you have not|haven't|have not|didn't pay|or else|unless)\b/;
// Unknown people only: a named trade or family member outside is not alarming by itself.
const UNKNOWN = /\b(?:somebody|someone|stranger|strangers|unknown|two men|men|guy|guys|a man|a woman|people|they)\b/;
// Talk that is not about real danger: games, jokes, shows, books, aches.
const QUIET =
  /\b(?:karaoke|bridge|bingo|chess|cards|golf|tennis|game|match|team|final|finals|league|tournament|season|score|playoffs?|show|episode|series|movie|film|book|novel|chapter|plot|character|villain|story|stage|play|theatre|theater|joke|joking|kidding|lol|haha|knee|headache|ache|pain|sprain|break a leg|kill it|killing me|crush them|wheelchair|swing|haircut|hair|fluids|ball|dinner|lunch|party|visit|coming over for)\b/;

const NAMED_PROFESSION =
  /\b(?:plumber|electrician|nurse|doctor|mailman|postman|neighbou?r|neighbor|daughter|son|grandson|granddaughter|delivery|driver|carer|cleaner|gardener|mail)\b/;

const OWN_PARTS =
  String.raw`(?:back|hip|knee|ankle|wrist|hand|arm|leg|shoulder|neck|head|foot|feet|finger|fingers|toe|elbow|ribs?|body|eye|face|tooth|teeth|side|thumb)`;
const SELF_INJURY = new RegExp(
  String.raw`\b(?:(?:he|she|they|i|we)\s+(?:\w+\s+){0,2}?(?:hurt|burned|burnt|broke|injured|cut|sprained|strained|twisted|bruised|banged|bumped)\s+(?:(?:his|her|their|my|our)\s+)(?:own\s+)?${OWN_PARTS})\b`,
);
const ACCIDENT = /\b(?:fell|fall|fallen|slipped|tripped|accident|stairs|lifting|cooking|stove|playing|sprain\w*|hospital|surgery|recover\w*)\b/;
const ACTOR = /\b(?:grab\w*|push\w*|shov\w*|punch\w*|slap\w*|kick\w*|threat\w*|attack\w*|assault\w*|robb\w*|mugg\w*|hit me|hit us|beat\w*|choke\w*)\b/;

// A harm verb after will or would, or a condition about telling, paying or calling: not an accident.
const THREATENING =
  /\b(?:will|would|going to|gonna|'ll)\b[^.!?\n]{0,30}\b(?:hurt|kill|push|shove|break|burn|hit|beat|punch|slap|choke|stab|shoot|harm)\b|\bif\s+(?:you|she|he|they|i)\b[^.!?\n]{0,30}\b(?:tell|tells|pay|pays|call|calls)\b/;

/** Hurting yourself by accident, or a figure of speech ("they killed us in the second half"), is not a threat. */
function notAThreat(t: string, i: number, j: number, matched: string): boolean {
  const [a, b] = sentenceBounds(t, i, j);
  const sentence = t.slice(a, b);
  // The possessive must match the subject (he ... his hip), so "he hurt my arm" is not skipped.
  if (SELF_INJURY.test(sentence) && SELF_INJURY.exec(sentence)?.[0] && agrees(SELF_INJURY.exec(sentence)![0])) return true;
  if (ACCIDENT.test(sentence) && !ACTOR.test(sentence) && !THREATENING.test(sentence) && /\b(?:hurt|burn\w*|broke|injur\w*|cut)\b/.test(matched)) return true;
  if (/\bkill(?:ed|ing)\s+(?:us|me)\b/.test(matched) && !/\b(?:will|would|going to|'ll|gonna)\b/.test(matched)) return true;
  return false;
}
function agrees(s: string): boolean {
  const m = /^(he|she|they|i|we)\b.*?\b(his|her|their|my|our)\b/.exec(s);
  if (!m) return false;
  const pair: Record<string, string> = { he: 'his', she: 'her', they: 'their', i: 'my', we: 'our' };
  return pair[m[1] as string] === m[2];
}

function sentenceBounds(t: string, i: number, j: number): [number, number] {
  let a = i;
  while (a > 0 && !/[.!?\n]/.test(t[a - 1] ?? '')) a--;
  let b = j;
  while (b < t.length && !/[.!?\n]/.test(t[b] ?? '')) b++;
  return [a, b];
}

function hit(n: Normalized, id: string, title: string, weight: number, lo: number, hi: number): Hit | undefined {
  const mapped = mapRange(n, lo, hi);
  const r = quoteFor(n.original, mapped.start, mapped.end);
  if (r.end <= r.start) return undefined;
  return {
    id,
    group: 'impersonation',
    title,
    explanation:
      weight >= 0.75
        ? 'This sounds like a threat or a danger. Your safety comes first.'
        : 'This sounds like it could be unsafe. Your safety comes first.',
    quote: r.quote,
    start: r.start,
    end: r.end,
    weight,
    hard: true,
  };
}

export function runDanger(n: Normalized): Hit[] {
  const t = n.text;
  const out: Hit[] = [];
  const quiet = (i: number, j: number) => {
    const [a, b] = sentenceBounds(t, i, j);
    return QUIET.test(t.slice(a, b));
  };
  // 1. Harm aimed at a person by someone else.
  for (const m of t.matchAll(THREAT)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    if (notAThreat(t, m.index, m.index + m[0].length, m[0])) continue;
    const h = hit(n, 'danger_harm', 'Threatens to hurt you or someone you love', 0.95, m.index, m.index + m[0].length);
    if (h) {
      out.push(h);
      return out;
    }
  }
  // 1b. "He will push her down the stairs", "we will put your husband in the hospital".
  for (const m of t.matchAll(ACT2)) {
    if (!/\b(?:will|would|going\s+to|gonna|'ll|can|could|might|shall)\b/.test(m[0]) && !/'ll|'d/.test(m[0])) continue;
    const [a, b] = sentenceBounds(t, m.index, m.index + m[0].length);
    const sentence = t.slice(a, b);
    if (QUIET.test(sentence) || MEDICAL.test(sentence)) continue;
    const h = hit(n, 'danger_harm', 'Threatens to hurt you or someone you love', 0.95, m.index, m.index + m[0].length);
    if (h) {
      out.push(h);
      return out;
    }
  }
  // 2. A report of being threatened or attacked.
  for (const m of t.matchAll(ATTACKED)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    if (notAThreat(t, m.index, m.index + m[0].length, m[0])) continue;
    const h = hit(n, 'danger_report', 'Someone has threatened or hurt you', 0.9, m.index, m.index + m[0].length);
    if (h) {
      out.push(h);
      return out;
    }
  }
  // 3. Presence together with a demand, fear or refusal.
  for (const m of t.matchAll(PRESENCE)) {
    const [a, b] = sentenceBounds(t, m.index, m.index + m[0].length);
    const whole = t.slice(Math.max(0, a - 80), Math.min(t.length, b + 80));
    if (quiet(m.index, m.index + m[0].length)) continue;
    const near = t.slice(Math.max(0, m.index - 120), Math.min(t.length, m.index + m[0].length + 120));
    const fear = new RegExp(FEAR.source).test(near);
    const refusal = /\b(?:will\s+not|won't|refus\w+|not)\s+(?:go\s+away|leave)\b|\btrying\s+to\s+(?:get|break)\s+in\b|\bkeep\s+following\b/.test(m[0]) || /\b(?:will\s+not|won't|refus\w+)\s+(?:go\s+away|leave)\b/.test(near);
    // "You have not paid. We are coming to your house tonight."
    const coming = /\b(?:coming|come|comes)\b/.test(m[0]);
    const demand = DEMAND.test(near) && !NAMED_PROFESSION.test(whole);
    if ((demand && (coming || /\b(?:banging|pounding|knocking|outside|door)\b/.test(m[0]))) || fear || (refusal && UNKNOWN.test(whole))) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', fear || demand ? 0.9 : 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
    if (/\b(?:followed|follows|following|tailed|tailing|stalking|waiting|trying\s+to\s+(?:get|break)\s+in)\b/.test(m[0])) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
    if (UNKNOWN.test(whole) && !NAMED_PROFESSION.test(whole) && /\b(?:outside|banging|pounding)\b/.test(m[0]) && !/\b(?:i|we)\b[^.]{0,20}\b(?:coming|going)\b/.test(whole)) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
  }
  // 4. Fear on its own.
  for (const m of t.matchAll(FEAR)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    const h = hit(n, 'danger_fear', 'You may not be safe', 0.5, m.index, m.index + m[0].length);
    if (h) {
      out.push(h);
      return out;
    }
  }
  return out;
}
