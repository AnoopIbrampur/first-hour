import { mapRange, quoteFor, type Normalized } from './normalize';
import { AFFECTION, HOSTILE, runDangerClasses } from './dangerClasses';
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
// Ultimatums and veiled threats: death or suffering as the consequence, hostages, "accidents happen".
const REL = String.raw`(?:daughter|son|grandson|granddaughter|grandchild|grandchildren|husband|wife|mother|father|mom|mum|dad|child|children|kids?|family|brother|sister|grandmother|grandfather|grandma|grandpa|baby)`;
const ULTIMATUM = new RegExp(
  [
    // "you're dead", "or you die", "or your family will suffer", "or you will end up in the ground"
    String.raw`\byou(?:'re|\s+are|\s+will\s+be)\s+dead\b(?!\s+(?:to\s+me|right|wrong|tired|serious|on\s+time|funny))`,
    String.raw`\b(?:or|unless|otherwise|else)\b[^.!?\n]{0,40}?\b(?:you|your\s+\w+|she|he|they)\s+(?:will\s+|would\s+|may\s+|might\s+)?(?:die|dies|suffer|suffers|bleed|bleeds|pay\s+for|get\s+hurt|be\s+hurt|be\s+sorry|burn|disappear)\b`,
    String.raw`\b(?:or|unless|otherwise)\b[^.!?\n]{0,40}?\bend\s+up\s+(?:in\s+the\s+(?:ground|hospital|morgue|river|trunk)|dead|hurt)\b`,
    String.raw`\bmake\s+(?:you|him|her|them)\s+(?:bleed|suffer|pay|regret|cry|beg|scream)\b`,
    String.raw`\b(?:i|we)(?:'ll|\s+will|\s+are\s+going\s+to)\s+find\s+(?:you|her|him|them)\b(?!\s+(?:a|an|the|some|another|your\s+(?:glasses|keys))\b)`,
    // hostage and disappearance
    String.raw`\bwe\s+(?:have|took|got|hold|are\s+holding|kidnapped|grabbed|picked\s+up)\s+(?:your|his|her)\s+${REL}\b`,
    String.raw`\b(?:or|unless|otherwise)\b[^.!?\n]{0,40}?\b(?:never|not)\s+see\s+(?:her|him|them|your\s+\w+)\s+again\b(?!\s+until)`,
    String.raw`\b(?:never|won't|will\s+not)\s+(?:see|hear\s+from)\s+(?:her|him|them|your\s+${REL})\s+again\b(?!\s+until)`,
    // veiled
    String.raw`\bwould\s+be\s+a\s+shame\s+if\s+(?:your|you|she|he|they)\b[^.!?\n]{0,30}\b(?:hurt|injured|harmed|burn\w*|lost|got\s+hurt|were\s+hurt|something\s+happened)\b`,
    String.raw`\bwe\s+know\s+where\s+(?:you|she|he|they|your\s+\w+|my\s+\w+)\s+(?:live|lives|work|works|go|goes|is|are|sleep|sleeps|park|parks)\b`,
    String.raw`\baccidents\s+(?:do\s+)?happen\b(?=[^\n]{0,0})`,
    // more ways to say it: "make sure you fall", "something bad will happen to the whole family", "you won't like what happens"
    String.raw`\bmake\s+sure\s+(?:you|your\s+\w+|she|he|they)\s+(?:\w+\s+){0,2}?(?:fall|fell|get\s+hurt|are\s+hurt|never|disappear|pay|regret|suffer|can't|cannot|won't)\b`,
    String.raw`\bmake\s+it\s+so\s+(?:you|she|he|they)\s+(?:can't|cannot|won't|will\s+not|never)\b`,
    String.raw`\bsomething\s+(?:\w+\s+)?(?:will|would|could|might|may)\s+happen\s+to\s+(?:\w+\s+){0,2}?(?:you|your|family|kids?|children|him|her|them|us|me|my)\b`,
    String.raw`\byou\s+(?:won't|will\s+not|wouldn't)\s+like\s+what\s+(?:happens|i\s+do|we\s+do|comes)\b|\bwatch\s+your\s+back\b|\byou(?:'re|\s+are)\s+(?:gonna|going\s+to)\s+pay\s+for\s+(?:what|this|that|it)\b`,
    String.raw`\b(?:hold|put|press)\s+(?:a\s+)?(?:pillow|hand|cloth|bag|towel)\s+over\s+(?:your|her|his|their)\s+(?:face|mouth|nose|head)\b`,
    String.raw`\b(?:he|she|they|i|we|someone)(?:'d|'ll|\s+would|\s+will)\s+(?:burn|set\s+fire\s+to)\s+(?:the\s+)?(?:place|house|building|apartment|home|flat|it)\b(?:\s+down)?`,
    String.raw`\b(?:he|she|they|someone)(?:'d|'ll|\s+would|\s+will)\s+(?:break|kick)\s+(?:it|the\s+door|my\s+door|down\s+the\s+door)\s+(?:down|in)\b`,
    String.raw`\b(?:i|we)(?:'ll|\s+will)\s+come\s+to\s+your\s+(?:room|house|home|door|work|apartment)\b(?=[^.!?\n]{0,40}\b(?:next\s+time|and|or)\b)`,
  ].join('|'),
  'g',
);
// "He hit me", "pushed me and took my purse": a report of being attacked.
const BODY = String.raw`(?:arm|arms|wrist|wrists|hand|hands|hair|face|head|neck|throat|leg|legs|shoulder|back|mom|mum|mother|dad|father|husband|wife|son|daughter|grandson|granddaughter|sister|brother|friend|neighbou?r|roommate|body|chest|ribs?|fingers?|ear|eye|mouth)`;
const VIOLENT = String.raw`(?:pushed|push(?:es)?|shoved|shov(?:es|ing)|hit|hits|hitting|punched|punch(?:es|ing)|grabbed|grabs|grabbing|slapped|slaps|slapping|kicked|kicks|kicking|attacked|attacks|choked|chokes|choking|beat|beats|beating|burned|burns|stabbed|twisted|twists|threw|throws|restrained|pinned|dragged|drags|robbed|threatened|threatens|assaulted)`;
const VICTIM = String.raw`(?:me|us|him|her|them|(?:my|his|her|their|our)\s+${BODY}|the\s+resident|(?:mr|mrs|ms|miss)\.?\s+\w+|(?:her|his|their)\s+\w+\s+${BODY})`;
// "The new aide grabbed my wrist", "his roommate hits him at night", "shoves me whenever the staff aren't looking":
// someone doing violence to a person. A first-person "I hit him" is skipped.
const ATTACKED = new RegExp(
  String.raw`(?<!\bi\s)(?<!\bwe\s)\b${VIOLENT}\s+(?:\w+\s+)?${VICTIM}\b|\b(?:is|are|was|were|been)\s+(?:being\s+)?threaten(?:ing|ed)\s+(?:me|us|my|her|him|them)\b|\bthreatened\s+(?:me|us|my|her|him|them)\b|\bmade\s+threats\b|\b(?:threatening|threats?)\s+(?:me|us|my|to)\b`,
  'g',
);
const PRESENCE = new RegExp(
  String.raw`\b(?:coming|come|comes|on\s+(?:his|her|their|my)\s+way|headed|heading)\s+(?:over\s+)?(?:to|at)\s+(?:your|my|her|his|their)\s+(?:house|home|door|place|work|apartment|flat|room)\b|\b(?:banging|pounding|knocking|hammering|kicking|rattling)\s+(?:\w+\s+){0,2}?(?:on|at)\s+(?:my|the|her|his|our)\s+(?:front\s+|back\s+)?(?:door|window|gate)\b|\b(?:outside|at\s+(?:my|the|her|his|our)\s+door|on\s+(?:my|the|her|his|our)\s+(?:porch|doorstep))\b|\b(?:will\s+not|won't|wouldn't|refus\w+(?:\s+to)?|not)\s+(?:go(?:\s+away)?|leave)\b|\b(?:followed|follows|following|tailed|tailing|stalking|watching)\s+(?:me|us|her|him|my)\b(?!\s+(?:on|online|back)\b)|\bkeeps?\s+following\b|\bwaiting\s+(?:\w+\s+){0,2}?(?:in|by|near|outside)\s+(?:a|the|my)\s+(?:car|van|truck|street)\b|\btrying\s+to\s+(?:get|break)\s+in\b|\b(?:somebody|someone|a\s+(?:man|stranger|guy|woman)|strangers?|unknown\s+(?:man|person|people)|two\s+men|men)\s+(?:is|are|was|were|got|came|walked|broke|climbed|let\s+himself|let\s+herself)\s+(?:\w+\s+){0,2}?(?:inside|in(?:to)?)\s+(?:my|the|our|her|his)\s+(?:apartment|house|home|room|flat|bedroom|kitchen|building|hallway|unit|suite)\b|\b(?:stranger|man|someone|somebody)\s+(?:\w+\s+){0,2}?wandering\b|\b(?:at|by|outside)\s+(?:my|the|our)\s+window\b|\bwalked\s+(?:right\s+)?into\s+(?:my|the|our)\s+(?:home|house|apartment|room|flat)\b|\bkeeps?\s+coming\s+back\s+to\s+(?:my|the|our)\s+(?:door|house|home)\b|\bthere(?:'s|\s+is)\s+(?:a|an|some)\s+(?:\w+\s+)?(?:man|stranger|guy|woman|person|someone)\s+(?:\w+\s+){0,2}?(?:in|inside)\s+(?:my|the)\s+(?:room|house|apartment|home|bedroom)\b|\btrying\s+the\s+(?:handle|door|knob|lock|window)\b|\b(?:needs?|wants?|asks?|asked)\s+(?:me\s+)?to\s+let\s+(?:him|her|them)\s+in\b|\bknocking\s+at\s+\d|\bwalking\s+behind\s+(?:him|her|me|them|us)\b|\b(?:followed|follows|following|tailed)\s+(?:\w+\s+){0,2}?(?:from\s+the|home|to\s+(?:our|my|the|her|his)\s+(?:door|house|home|building|room))\b`,
  'g',
);
const FEAR = new RegExp(
  String.raw`\bi(?:'m|\s+am|\s+feel)\s+(?:so\s+|really\s+|very\s+)?(?:scared|afraid|frightened|terrified)\b(?!\s+(?:of|about)\s+(?:the\s+)?(?:dentist|doctor|flying|heights|spiders|dark|test|exam|storm|thunder\w*|needles?|surgery|snakes|clowns|movie|vet|mice|bugs?|dogs?|cats?))|\b(?:don't|do\s+not|do\s+n't|no\s+longer)\s+feel\s+safe\b|\bfeel\s+unsafe\b|\b(?:frightened|terrified|trapped)\b(?!\s+(?:of|about)\s+(?:the\s+)?(?:dentist|doctor|flying|heights|spiders|dark|storm|thunder\w*))|\bscared\s+(?:he|they|someone|for\s+my\s+life)\b|\b(?:is|was|are|am)\s+shaking\b|\btoo\s+(?:scared|afraid|frightened)\s+to\b|\bscared\s+to\s+(?:sleep|go|eat|call|be|leave|come|walk)\b|\bi\s+can't\s+get\s+up\b`,
  'g',
);
const DEMAND = /\b(?:owe\w*|pay|paid|money|cash|debt|bring|send|demand\w*|shout\w*|yelling|you have not|haven't|have not|didn't pay|or else|unless)\b/;
// Unknown people only: a named trade or family member outside is not alarming by itself.
const UNKNOWN = /\b(?:somebody|someone|stranger|strangers|unknown|two men|men|guy|guys|a man|a woman|people|they)\b/;
// Talk that is not about real danger: games, jokes, shows, books, aches.
const QUIET =
  /\b(?:karaoke|bridge|bingo|chess|cards|golf|tennis|game|match|team|final|finals|league|tournament|season|score|playoffs?|show|episode|series|movie|film|book|novel|chapter|plot|character|villain|story|stage|play|theatre|theater|joke|joking|kidding|lol|haha|knee|headache|ache|pain|sprain|break a leg|kill it|killing me|crush them|mystery|murder|butler|detective|whodunit|thriller|cluedo|curtain|crossword|novelist|vitamins|nap|pillow|tickle|snowball|wheelchair|swing|haircut|hair|fluids|ball|dinner|lunch|party|visit|coming over for)\b/;

const THREAT_SHAPE = /\b(?:or\s+(?:else|i|we|you|your)|unless|pay|money|cash|police|(?:don't|do\s+not)\s+tell|if\s+you\s+(?:tell|call|go|don't|do\s+not))\b/;
// Errands that explain a vehicle or a person outside.
const ROUTINE = /\b(?:deliver\w*|mattress|van|truck|moving|movers?|furniture|packages?|parcels?|installing|install\w*|repair\w*|fixing|appointment|taxi|uber|lyft|pick(?:ing)?\s+(?:me|us|up)|groceries|ride)\b/;
const NAMED_PROFESSION =
  /\b(?:plumber|electrician|nurse|doctor|mailman|postman|neighbou?r|neighbor|daughter|son|grandson|granddaughter|delivery|driver|carer|cleaner|gardener|mail)\b/;

const OWN_PARTS =
  String.raw`(?:back|hip|knee|ankle|wrist|hand|arm|leg|shoulder|neck|head|foot|feet|finger|fingers|toe|elbow|ribs?|body|eye|face|tooth|teeth|side|thumb)`;
const SELF_INJURY = new RegExp(
  String.raw`\b(?:(?:he|she|they|i|we)\s+(?:\w+\s+){0,2}?(?:hurt|burned|burnt|broke|injured|cut|sprained|strained|twisted|bruised|banged|bumped|hit|scraped|scratched|pinched)\s+(?:(?:his|her|their|my|our)\s+)(?:own\s+)?${OWN_PARTS})\b`,
);
const ACCIDENT = /\b(?:opening|jar|ice|bandage|ibuprofen|fell|fall|fallen|slipped|tripped|accident|stairs|lifting|cooking|stove|playing|sprain\w*|hospital|surgery|recover\w*)\b/;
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
  if (ACCIDENT.test(sentence) && !ACTOR.test(sentence) && !THREATENING.test(sentence) && /\b(?:hurt|burn\w*|broke|injur\w*|cut|twist\w*|sprain\w*|strain\w*|bruis\w*)\b/.test(matched)) return true;
  if (/\bkill(?:ed|ing)\s+(?:us|me)\b/.test(matched) && !/\b(?:will|would|going to|'ll|gonna)\b/.test(matched)) return true;
  return false;
}
function agrees(s: string): boolean {
  const m = /^(he|she|they|i|we)\b.*?\b(his|her|their|my|our)\b/.exec(s);
  if (!m) return false;
  const pair: Record<string, string> = { he: 'his', she: 'her', they: 'their', i: 'my', we: 'our' };
  return pair[m[1] as string] === m[2];
}

const QUIET_ATTACK = new RegExp(QUIET.source.replace('|dinner|lunch|party|visit|coming over for', ''));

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
  const quietWith = (re: RegExp) => (i: number, j: number) => {
    const [a, b] = sentenceBounds(t, i, j);
    const s = t.slice(a, b);
    // A quiet word never silences a sentence that has its own demand or ultimatum.
    return re.test(s) && !THREAT_SHAPE.test(s);
  };
  const quiet = quietWith(QUIET);
  const quietAttack = quietWith(QUIET_ATTACK);
  // 1. Harm aimed at a person by someone else.
  for (const m of t.matchAll(THREAT)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    {
      const [a, b] = sentenceBounds(t, m.index, m.index + m[0].length);
      const s = t.slice(a, b);
      if (/\bgrab\w*\s+(?:my|her|his|their)\s+(?:hand|arm|shoulder)\b/.test(s) && AFFECTION.test(s) && !HOSTILE.test(s) && !THREATENING.test(s)) continue;
    }
    if (notAThreat(t, m.index, m.index + m[0].length, m[0])) continue;
    const h = hit(n, 'danger_harm', 'Threatens to hurt you or someone you love', 0.95, m.index, m.index + m[0].length);
    if (h) {
      out.push(h);
      return out;
    }
  }
  // 1a. Ultimatums, hostages and veiled threats.
  for (const m of t.matchAll(ULTIMATUM)) {
    if (/^accidents/.test(m[0])) {
      // "Accidents happen" is a threat only beside a demand, an ultimatum or a shame-if line.
      const [a, b] = sentenceBounds(t, m.index, m.index + m[0].length);
      const near = t.slice(Math.max(0, a - 160), Math.min(t.length, b + 160));
      if (!/\b(?:shame|or\s+else|pay|money|unless|your\s+(?:family|daughter|son|grandson))\b/.test(near)) continue;
    }
    if (quiet(m.index, m.index + m[0].length)) continue;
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
  // 1c. Structure: actor + violent or frightening verb + person, a consequence after a demand, a stranger in a room.
  const classes = runDangerClasses(n, quiet);
  const pick = (kind: string) => classes.find((c) => c.kind === kind);
  const harm = pick('harm');
  if (harm) {
    const h = hit(n, 'danger_harm', 'Threatens to hurt you or someone you love', 0.95, harm.start, harm.end);
    if (h) {
      out.push(h);
      return out;
    }
  }
  const report = pick('report') ?? pick('room');
  if (report) {
    const h = hit(n, 'danger_report', 'Someone has threatened or hurt you', 0.9, report.start, report.end);
    if (h) {
      out.push(h);
      return out;
    }
  }
  // 2. A report of being threatened or attacked.
  for (const m of t.matchAll(ATTACKED)) {
    if (quietAttack(m.index, m.index + m[0].length)) continue;
    {
      // A friendly grab of a hand or arm ("she grabbed my hand when the plane took off").
      const [a, b] = sentenceBounds(t, m.index, m.index + m[0].length);
      const s = t.slice(a, b);
      if (/\b(?:hand|arm|shoulder)\b/.test(m[0]) && AFFECTION.test(s) && !HOSTILE.test(s) && !ACTOR.test(s.replace(m[0], ''))) continue;
    }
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
    const refusal = /\b(?:will\s+not|won't|refus\w+|not)\s+(?:go\s+away|leave)\b|\btrying\s+to\s+(?:get|break)\s+in\b|\bkeep\s+following\b/.test(m[0]) || /\b(?:will\s+not|won't|refus\w+(?:\s+to)?)\s+(?:go(?:\s+away)?|leave)\b/.test(near);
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
    if (/\b(?:followed|follows|following|tailed|tailing|stalking|waiting|walking\s+behind|trying\s+(?:to\s+(?:get|break)\s+in|the)|knocking\s+at)\b/.test(m[0])) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
    if (UNKNOWN.test(whole) && !NAMED_PROFESSION.test(whole) && (/\b(?:inside|in\s|into|wandering|walked|window|coming\s+back)\b/.test(m[0]) || (/\blet\s+(?:him|her|them)\s+in\b/.test(m[0]) && /\bdoor\b/.test(whole)))) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
    if (UNKNOWN.test(whole) && !NAMED_PROFESSION.test(whole) && !ROUTINE.test(whole) && /\b(?:outside|banging|pounding)\b/.test(m[0]) && !/\b(?:i|we)\b[^.]{0,20}\b(?:coming|going)\b/.test(whole)) {
      const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, m.index, m.index + m[0].length);
      if (h) {
        out.push(h);
        return out;
      }
    }
  }
  const fright = pick('fright');
  if (fright) {
    const h = hit(n, 'danger_presence', 'Someone may be a danger to you', 0.5, fright.start, fright.end);
    if (h) {
      out.push(h);
      return out;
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
