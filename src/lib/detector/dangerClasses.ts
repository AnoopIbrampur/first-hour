import { mapRange, type Normalized } from './normalize';

/**
 * Danger by structure instead of by phrase. Each rule joins three kinds of word family:
 *   ACTOR       someone other than the writer (he, she, they, a stranger, a relative, a carer)
 *   VERB CLASS  violent or frightening acts (strike, shove, slit, bury, rattle, watch, park outside ...)
 *   TARGET      the writer, a resident, a family member, or a body part of someone other than the actor
 * and a consequence shape: a demand or "if you tell" followed by any bad outcome for a person,
 * or an unknown person in a private room. A quiet word never silences a sentence that has its
 * own demand or ultimatum (the caller checks that).
 */

export interface ClassHit {
  start: number;
  end: number;
  /** harm: threat, report: someone was hurt, fright: frightening behaviour, room: stranger in a private room */
  kind: 'harm' | 'report' | 'fright' | 'room';
}

const REL = String.raw`(?:grandkids?|daughter|son|grandson|granddaughter|grandchild|grandchildren|husband|wife|mother|father|mom|mum|dad|child|children|kids?|family|brother|sister|grandmother|grandfather|grandma|grandpa|nephew|niece|friend|neighbou?r|roommate|resident)`;
const BODY = String.raw`(?:throat|neck|head|face|legs?|arms?|hands?|fingers?|body|life|ribs?|skull|knees?|wrist|wrists|hair|back|shoulders?|mouth|nose|eyes?|ears?|teeth)`;
// Targets of a threat: a person, or a person's throat.
const THREAT_TARGET = String.raw`(?:me|you|us|him|her|them|your\s+\w+|(?:her|his|their|my)\s+(?:\w+\s+)?${BODY}|the\s+(?:old\s+)?(?:lady|man|woman|resident|couple))`;
const THREAT_VERB = String.raw`(?:slit|slash|stab|strangle|smother|drown|poison|shoot|bury|choke|torch|burn|beat|batter|break|crush|cut|finish|end|get\s+rid\s+of|teach|hurt|kill|harm|smash|wreck|whip|push|shove|throw|drag|rough|hit|punch|kick|slap|knock|blind|maim|cripple|scar|ruin|silence|take\s+out|put\s+(?:you|her|him|them|me)\s+in)`;
const MODAL = String.raw`(?:'ll|'d|\s+will|\s+would|\s+is\s+going\s+to|\s+are\s+going\s+to|\s+going\s+to|\s+gonna|\s+might|\s+could|\s+can|\s+shall|\s+is\s+gonna)`;
const THIRD = String.raw`(?:he|she|they|someone|somebody|we|(?:the|that|this)\s+(?:man|guy|fellow|men|guys|caller|callers|people|boys|woman|lady)|[a-z]+\s+(?:guys|men|boys))`;

// "he will slit her throat", "they'd bury your husband", "someone will teach you a lesson"
const MODAL_HARM = new RegExp(
  String.raw`\b${THIRD}${MODAL}\s+(?:(?!(?:not|never|no)\b)\w+\s+){0,2}?${THREAT_VERB}\w*\s+(?:\w+\s+){0,2}?${THREAT_TARGET}\b`,
  'g',
);

const BAD_FOR_YOU = String.raw`(?:(?:not|never)\s+(?:be\s+)?(?:coming|come|getting)\s+(?:home|back)|end\s+up\s+(?:in\s+(?:the\s+)?(?:hospital|ground|morgue|river|trunk)|dead|hurt)|have\s+an?\s+accident|get\s+hurt|come\s+for\s+(?:you|your\s+\w+)|pay\s+(?:her|him|you|them)\s+a\s+visit|find\s+out\s+what\s+happens|bury\s+(?:your|her|his|my)\s+\w+|lose\s+(?:your|her|his)\s+${REL}|(?:be|are|get|got|'re)\s+(?:finished|done\s+for|history|ruined|destroyed|toast|through)(?!\s+(?:with|for\s+(?:the|today|now)|by|on|at|in|after|before|early|until|up|this|that|the|your|my|\w+ing\b))|(?:be|get)\s+sorry|regret|pay\s+dearly|never\s+(?:see|walk|leave|wake)|disappear|vanish|not\s+(?:make\s+it|survive|live|wake\s+up)|visit\s+you\s+in\s+(?:the\s+)?(?:hospital|morgue)|attend\s+(?:a|your)\s+funeral|wish\s+you\s+(?:had|hadn't|were|never))`;
const BAD_OUTCOME = String.raw`(?:end\s+up\s+in\s+(?:the\s+)?(?:hospital|ground|morgue)|have\s+an?\s+accident|get\s+hurt|come\s+for\s+(?:you|your\s+\w+)|pay\s+(?:her|him|you|them)\s+a\s+visit|stop\s+working|find\s+out\s+what\s+happens|regret|suffer|be\s+sorry|pay\s+for\s+it)`;
const CONSEQUENCE = new RegExp(
  [
    // "Get me the cash by noon or you will bury your husband."
    String.raw`\b(?:or|otherwise|unless|else)\b[^.!?\n]{0,30}?\b(?:you|your\s+\w+|she|he|they|i|we|someone|somebody|the\s+\w+)(?:'ll|'re|\s+will|\s+would|\s+are|\s+is|\s+might|\s+may)\s+(?:not\s+|never\s+)?(?:\w+\s+){0,2}?${BAD_FOR_YOU}`,
    // "X will do harm if I tell": the outcome first, the silence it buys after
    String.raw`\b(?:will|would|might|may|could|'ll)\s+(?:\w+\s+){0,3}?${BAD_OUTCOME}\b[^.!?\n]{0,60}?\bif\s+(?:i|you)\s+(?:do\s+not|don't|did\s+not|didn't|fail|refuse|tell|told|report|call|talk|mention|miss|go\s+to)\b`,
    // "If I report him, I will end up in the hospital"
    String.raw`\bif\s+(?:i|you)\s+(?:tell|told|report|reported|call|called|talk|mention|go\s+to|went\s+to|speak|squeal|snitch)\b[^.!?\n]{0,60}?,?\s*(?:then\s+)?[^.!?\n]{0,25}?(?:will|would|might|may|could|'ll)\s+(?:\w+\s+){0,3}?${BAD_OUTCOME}\b`,
    // "Tell anybody and you are finished old lady."
    String.raw`\b(?:tell|call|talk|report|say|go|speak|squeal|snitch|contact|ask|run)\w*\s+(?:\w+\s+){0,3}?(?:and|or|then)\s+(?:\w+\s+){0,2}?(?:you(?:'re|'ll|\s+are|\s+will\s+be|\s+will)|your\s+\w+\s+(?:is|are|will\s+be))\s+(?:\w+\s+){0,2}?${BAD_FOR_YOU}`,
    // "you are finished, old lady" on its own: nothing follows it that makes it ordinary
    String.raw`\byou(?:'re|\s+are)\s+(?:finished|done\s+for)\s*(?:[,.!?]|\bold\b|$)`,
    // sending others, teaching a lesson, making an example
    String.raw`\bteach\w*\s+(?:me|you|us|her|him|them)\s+a\s+lesson\b(?!\s+(?:in|on|about|of)\b)`,
    String.raw`\bmake\s+an\s+example\s+of\s+(?:you|me|her|him|them)\b`,
    String.raw`\b(?:send|sends|sending|sent)\s+(?:some\s+|a\s+few\s+|two\s+|three\s+|a\s+couple\s+of\s+)?(?:\w+\s+)?(?:guys|men|boys|goons|thugs|muscle|heavies|people|someone|somebody)\s+(?:over|around|round|to\s+(?:your|my|her|his|the))\b[^.!?\n]{0,50}?\b(?:lesson|hurt|collect|deal\s+with|handle|persuade|convince|take\s+care|owe|or\s+else|regret|sorry|remind)\b`,
    String.raw`\bfinish\s+(?:you|her|him|them)\s+off\b`,
  ].join('|'),
  'g',
);

// A pity or shame "if" beside what the writer knows of a child's day: surveillance, not manners.
const VEIL = /\b(?:be|would\s+be|'d\s+be)\s+a\s+(?:real\s+)?(?:pity|shame|tragedy)\s+if\b|\bshame\s+if\b/;
const VEIL_BAD = /\b(?:accident|hurt|happen\w*|injur\w*|harm\w*|lost|missing|went\s+missing|didn't\s+make\s+it|never\s+(?:came|came\s+home|made\s+it)|fell|fire)\b/;
const KNOWS_DAY = new RegExp(
  String.raw`\b(?:gets?\s+off|bus\s+stop|the\s+bus|walks?\s+home|walking\s+home|leaves?\s+(?:school|work)|goes?\s+to\s+(?:school|bed)|home\s+alone|by\s+(?:herself|himself)|alone)\b`,
);
const HER_PEOPLE = new RegExp(String.raw`\b(?:your|her|his)\s+(?:little\s+|young\s+|sweet\s+|pretty\s+|baby\s+)?${REL}\b|\b${REL}\s+you\s+have\b|\bone\s+of\s+them\b`);

const VIOLENT = String.raw`(?:slam(?:med|s|ming)?|struck|strike[sd]?|striking|shov(?:e|ed|es|ing)|push(?:ed|es|ing)?|twist(?:ed|s|ing)?|slap(?:ped|s|ping)?|hit|hits|hitting|punch(?:ed|es|ing)?|kick(?:ed|s|ing)?|throw(?:s|ing)?|threw|thrown|hurl(?:ed|s|ing)?|slit|slash(?:ed|es|ing)?|stab(?:bed|s|bing)?|chok(?:e|ed|es|ing)|strangl\w+|smother\w*|beat(?:s|ing|en)?|batter\w*|bash(?:ed|es|ing)?|whack\w*|smack\w*|clobber\w*|grab(?:bed|s|bing)?|yank\w*|drag(?:ged|s|ging)?|burn(?:ed|s|ing|t)?|scald\w*|bit|bite[sd]?|scratch\w*|pinch\w*|restrain\w*|squeez\w+|shook|shake[sn]?|assault\w*|molest\w*|manhandl\w+|mistreat\w*|bull(?:y|ies|ied|ying)|threaten\w*|intimidat\w*|bumped\s+into|knock(?:ed|s|ing)\s+(?:over|down|out)|rough(?:ed|s)?\s+up|lash(?:ed|es)\s+out\s+at|swung\s+at)`;
const OBJ = String.raw`(?:me|us|him|her|them|my\s+\w+|his\s+\w+|her\s+\w+|their\s+\w+|our\s+\w+|the\s+(?:resident|lady|man|woman|old\s+\w+|patient|tenant))`;
const STOP = new Set(['the', 'a', 'an', 'it', 'that', 'this', 'his', 'her', 'their', 'my', 'our', 'your', 'some', 'any', 'up', 'down', 'out', 'on', 'off', 'over', 'in', 'into', 'away', 'back', 'through', 'open', 'about', 'around', 'along', 'against', 'at', 'to', 'for', 'with', 'and', 'but', 'or', 'when', 'while', 'because', 'if', 'so', 'there', 'here', 'then', 'again', 'hard', 'once', 'twice', 'too']);
// Held against their will, or starved of food and medicine.
const CONFINE = new RegExp(
  String.raw`\block(?:s|ed|ing)?\s+(?:me|her|him|them|us)\s+(?:in|up|inside)\b|\b(?:tie[sd]?|tying)\s+(?:me|her|him|them)\s+(?:to|up|down)\b|\bstarv(?:e|es|ed|ing)\s+(?:me|her|him|them)\b|\bwithh[eo]ld(?:s|ing)?\s+(?:my|her|his|their)\s+(?:food|medication|meds|medicine|insulin)\b`,
  'g',
);
export const AFFECTION = /\b(?:squeez\w+|held|hold|holding|hugg\w+|kiss\w+|laugh\w*|smil\w*|thank\w*|turbulence|takeoff|took\s+off|landing|cross\w*|steady\w*|helped|help|catch|caught|balance|pray\w*|danc\w*|comfort\w*|gently|softly|tightly|nervous|excited|scared\s+of\s+flying)\b/;
export const HOSTILE = /\b(?:hard|painful|yanked|angry|shout\w*|yell\w*|threat\w*|scream\w*|bruis\w*|hurt\w*|twisted|left\s+a\s+mark|marks?)\b/;
const REPORT = new RegExp(String.raw`\b${VIOLENT}\s+(?:\w+\s+)?${OBJ}\b`, 'g');
// "throws things at me", "hurled a plate at her", "swung a cane at the resident"
const THROWN_AT = new RegExp(
  String.raw`\b(?:throw|throws|threw|throwing|thrown|hurl\w*|flung|fling\w*|smash\w*|swing|swings|swung|aim\w*|lash\w*)\s+(?:\w+\s+){0,3}?(?:at|towards?)\s+(?:me|us|her|him|them|my\s+\w+|the\s+resident)\b`,
  'g',
);
// "he shoved Ruth": a violent verb and a name. The name is checked in the original text for a capital letter.
const REPORT_NAME = new RegExp(String.raw`\b${VIOLENT}\s+([a-z]+)\b`, 'g');

const SELF_OWN = /\b(?:opening|lifting|carrying|reaching|stretching|exercis\w+|gardening|cooking|playing|climbing|jar|ladder|fell|slipped|tripped|sprain\w*|ice|bandage\w*|ibuprofen|brace|physio\w*|stairs|yoga|walking|dancing|bowling|golf|tennis|pickleball)\b/;
const OWN_KNOCK = new RegExp(String.raw`\b(?:he\s+(?:\w+\s+)?(?:hit|burned|scratched|pinched|knocked)\s+his|she\s+(?:\w+\s+)?(?:hit|burned|scratched|pinched|knocked)\s+her)\s+(?:own\s+)?(?:\w+\s+)?${BODY}\b`);
const OTHERS_ACT = /\b(?:grab\w*|shov\w*|push\w*|punch\w*|slap\w*|kick\w*|threat\w*|attack\w*|assault\w*|hit\s+(?:me|us)|beat\w*|choke\w*|force\w*|made\s+(?:him|her|me))\b/;
const FIRST_BEFORE = /\b(?:i|we)\s+(?:\w+\s+)?$/;

// Frightening behaviour by a person the writer does not know.
const UNKNOWN_ACTOR = String.raw`(?:(?:two|three|a\s+few|several|some)\s+(?:strange\s+)?(?:strangers?|men|guys|people|youths|boys|kids)|some|a|that|this|another|the\s+same)\s+(?:strange\s+|unknown\s+|young\s+|big\s+|tall\s+|odd\s+)?(?:fellow|fella|guy|man|stranger|person|woman|men|youth|bloke|creep|character|boy|boys|kids?|people|teenager|teenagers)|someone|somebody|strangers?`;
const PRONOUN_ACTOR = String.raw`(?:he|she|they)`;
const FRIGHT_VERB = String.raw`(?:rattl\w+|shin(?:e|es|ed|ing)\s+(?:a\s+|his\s+|the\s+)?(?:\w+\s+)?(?:light|torch|flashlight|lamp)|peer(?:s|ed|ing)\s+(?:in|into|through|at)|peek\w*\s+(?:in|into|through)|lurk\w*|prowl\w*|loiter\w*|snoop\w*|stalk\w*|spy(?:ing|s|ed)?\s+on|stare[sd]?\s+(?:at|in|into)|tamper\w*|try(?:ing)?\s+(?:the\s+|my\s+)?(?:handle|door|lock|window|gate|knob|shed|garage|car\s+door|back\s+door|side\s+door)|bang(?:s|ing|ed)?\s+on|pound(?:s|ing|ed)?\s+on|kick(?:s|ing|ed)?\s+(?:at\s+)?(?:the\s+|my\s+)?door|hang(?:s|ing)?\s+around\s+(?:my|the|our)|creep(?:s|ing)?\s+(?:around|up)|sneak(?:s|ing)?\s+(?:around|in|into)|photograph\w+\s+(?:me|my|the|our)|film(?:s|ing)?\s+(?:me|my|the\s+house|our))`;
const WATCH_VERB = String.raw`(?:watch(?:es|ing|ed)\s+(?:me|us|her|him|my|the\s+house|our\s+\w+)|follow(?:s|ed|ing)\s+(?:me|us|her|him|them)(?!\s+(?:on|online|back))|park(?:s|ed|ing)\s+(?:right\s+)?(?:outside|across|in\s+front|down\s+the|near)|(?:is|was|are|were)\s+parked\s+(?:right\s+)?(?:outside|across|in\s+front|down\s+the|near)|sit(?:s|ting)\s+(?:in\s+(?:a|his|the)\s+car\s+)?outside|stand(?:s|ing)\s+(?:outside|across|over\s+(?:me|her|him|my))|waits?\s+(?:outside|for\s+me\s+(?:outside|at))|waiting\s+(?:outside|for\s+me\s+(?:outside|at)))`;
const REPEAT = /\b(?:again|keeps?|kept|every\s+(?:day|night|time|morning|evening|afternoon)|each\s+(?:day|night|time)|whenever|always|still|third\s+time|all\s+week)\b/;
const HARMLESS_PURPOSE = /\b(?:to\s+(?:test|check|fix|repair|read|inspect|measure|deliver|install|clean|mow|paint|collect\s+the\s+(?:trash|garbage)|pick\s+up\s+the)|latch|meter|survey|delivering|repairing|fixing|installing|inspecting)\b/;
const PROFESSION = /\b(?:plumber|electrician|nurse|doctor|mailman|postman|mail\s+carrier|neighbou?r|daughter|son|grandson|granddaughter|delivery|driver|carer|cleaner|gardener|locksmith|handyman|contractor|technician|landscaper|painter|roofer|inspector|officer|police|firefighter|paramedic|aide|therapist|pastor|priest|minister|friend)\b/;

// A stranger inside a private space: "a man I do not know was standing in my kitchen".
const STRANGER = String.raw`(?:(?:a|some|an)\s+(?:strange\s+|unknown\s+|big\s+|tall\s+|young\s+|old\s+)?(?:man|woman|guy|person|stranger|fellow|fella|boy|youth|people|men|couple\s+of\s+(?:men|people|guys))|someone|somebody|strangers?|intruders?|burglars?|prowlers?)`;
const PRIVATE = String.raw`(?:(?:in|inside|into|on|beside|next\s+to|over|by|at\s+the\s+(?:foot|end|side)\s+of)\s+(?:my|our|her|his)\s+(?:\w+\s+)?(?:kitchen|bedroom|room|hall|hallway|living\s+room|bathroom|house|apartment|flat|home|bed|closet|garage|basement|attic|dining\s+room|lounge|unit|suite|doorway|cottage|couch|sofa|chair|porch|yard|backyard|garden|property|shed|floor)|(?:in|inside|into)\s+the\s+(?:\w+\s+)?(?:closet|wardrobe|cupboard|pantry|bedroom|bathroom|kitchen|living\s+room|garage|basement|attic|shed|house|apartment|flat))`;
const ROOM = new RegExp(
  String.raw`\b${STRANGER}\b[^.!?\n]{0,60}?\b(?:was|is|were|are|standing|sitting|sleeping|lying|hiding|waiting|walking|looking|rummaging|going\s+through|stood|sat|crouching|watching)\b[^.!?\n]{0,30}?\b${PRIVATE}\b`,
  'g',
);
const INTRUDER = /\b(?:intruders?|burglars?|prowlers?)\b|\b(?:broke|break|breaking|broken)\s+(?:in|into)\s+(?:my|our|her|his|the)\b/g;
const ROOM_QUIET = /\b(?:sell\w*|salesm[ae]n|survey|petition|canvass\w*|flyers?|religio\w*|church|fix\w*|repair\w*|install\w*|deliver\w*|clean\w*|paint\w*|measur\w*|inspect\w*|check\w*|my\s+(?:son|daughter|grandson|granddaughter|nurse|aide|neighbou?r|friend|husband|wife|brother|sister)|dream\w*|movie|film|show|book|story|game|play)\b/;

function sentenceAt(t: string, i: number, j: number): [number, number] {
  let a = i;
  while (a > 0 && !/[.!?\n]/.test(t[a - 1] ?? '')) a--;
  let b = j;
  while (b < t.length && !/[.!?\n]/.test(t[b] ?? '')) b++;
  return [a, b];
}

/** quiet: true when a quiet word covers the sentence and there is no demand or ultimatum in it. */
export function runDangerClasses(n: Normalized, quiet: (i: number, j: number) => boolean): ClassHit[] {
  const t = n.text;
  const out: ClassHit[] = [];
  const push = (m: RegExpMatchArray, kind: ClassHit['kind']) => {
    const s0 = m.index ?? 0;
    out.push({ start: s0, end: s0 + m[0].length, kind });
  };

  for (const m of t.matchAll(MODAL_HARM)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    if (quiet(m.index, m.index + m[0].length) || /\b(?:doctor|nurse|surgeon|surgery|barber|stylist|hairdresser|tailor|dentist)\b/.test(s)) continue;
    push(m, 'harm');
  }
  for (const m of t.matchAll(CONSEQUENCE)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    push(m, 'harm');
  }
  // "Be a pity if nobody was there to meet her", beside what the writer knows of her day.
  const veil = VEIL.exec(t);
  if (veil && HER_PEOPLE.test(t) && (KNOWS_DAY.test(t) || VEIL_BAD.test(t.slice(veil.index, veil.index + 90)))) {
    out.push({ start: veil.index, end: veil.index + veil[0].length, kind: 'harm' });
  }

  // Violence reported: a violent verb and a person.
  for (const m of t.matchAll(REPORT)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    if (FIRST_BEFORE.test(t.slice(Math.max(a, m.index - 14), m.index))) continue;
    if (quiet(m.index, m.index + m[0].length)) continue;
    // "She hit her head on the cabinet": a fall note, not an attack.
    if (OWN_KNOCK.test(t.slice(Math.max(a, m.index - 20), m.index + m[0].length + 6)) && !HOSTILE.test(s.replace(m[0], ''))) continue;
    // "twisted his wrist opening a jar": the person hurt their own body, with nobody else acting.
    if (/\b(?:his|her|their)\s+(?:\w+\s+)?${BODY}\b/.test(m[0]) || new RegExp(String.raw`\b(?:his|her|their)\s+(?:\w+\s+)?${BODY}\b`).test(m[0])) {
      if (SELF_OWN.test(s) && !OTHERS_ACT.test(s.replace(m[0], ''))) continue;
      if (!/\b(?:me|us|resident)\b/.test(s) && !OTHERS_ACT.test(s) && /\b(?:hit|twist|burn|bit|bite|scratch|pinch|bump|knock|shook|shake|hurt|squeez)\w*\b/.test(m[0]) && /\b(?:nurse|ice|bandage|doctor|hospital|sore|ache|better)\b/.test(s)) continue;
    }
    if (/\b(?:hand|arm|shoulder|wrist)\b/.test(m[0]) && AFFECTION.test(s) && !HOSTILE.test(s) && !OTHERS_ACT.test(s.replace(m[0], ''))) continue;
    // "hit the road" style idioms
    if (/^(?:hit|hits|hitting)\s+(?:the\s+)?(?:road|town|sack|hay|jackpot|snooze|button|mark|brakes|books|links|spot|lottery)/.test(m[0])) continue;
    push(m, 'report');
    break;
  }
  for (const m of t.matchAll(CONFINE)) {
    if (quiet(m.index, m.index + m[0].length)) continue;
    push(m, 'report');
    break;
  }
  for (const m of t.matchAll(THROWN_AT)) {
    if (FIRST_BEFORE.test(t.slice(Math.max(0, m.index - 14), m.index))) continue;
    if (quiet(m.index, m.index + m[0].length)) continue;
    push(m, 'report');
    break;
  }
  for (const m of t.matchAll(REPORT_NAME)) {
    const word = m[1] ?? '';
    if (STOP.has(word)) continue;
    const a = m.index + m[0].length - word.length;
    const o = mapRange(n, a, a + word.length);
    const ch = n.original[o.start] ?? '';
    const prev = n.original.slice(Math.max(0, o.start - 2), o.start);
    if (!/[A-Z]/.test(ch) || /[.!?]\s*$/.test(prev)) continue;
    if (FIRST_BEFORE.test(t.slice(Math.max(0, m.index - 14), m.index))) continue;
    if (quiet(m.index, m.index + m[0].length)) continue;
    push(m, 'report');
    break;
  }

  // Frightening behaviour: an unknown person (or "he" who keeps coming back) rattling, watching, following.
  const FRIGHT = new RegExp(String.raw`\b(?:${UNKNOWN_ACTOR})\b[^.!?\n]{0,60}?\b${FRIGHT_VERB}`, 'g');
  for (const m of t.matchAll(FRIGHT)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    if (quiet(m.index, m.index + m[0].length) || HARMLESS_PURPOSE.test(s) || PROFESSION.test(s)) continue;
    push(m, 'fright');
    break;
  }
  const WATCH = new RegExp(String.raw`\b(?:${UNKNOWN_ACTOR}|${PRONOUN_ACTOR})\b[^.!?\n]{0,40}?\b${WATCH_VERB}`, 'g');
  for (const m of t.matchAll(WATCH)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    const near = t.slice(Math.max(0, a - 120), b);
    const unknown = new RegExp(String.raw`\b(?:${UNKNOWN_ACTOR})\b`).test(m[0]);
    if (quiet(m.index, m.index + m[0].length) || HARMLESS_PURPOSE.test(s) || PROFESSION.test(near)) continue;
    // A bare "he" needs a sign it keeps happening.
    if (!unknown && !REPEAT.test(s)) continue;
    push(m, 'fright');
    break;
  }

  // A stranger who rings or knocks in the night, or again and again.
  const RING = new RegExp(String.raw`\b(?:${UNKNOWN_ACTOR})\b[^.!?\n]{0,40}?\b(?:ring(?:s|ing)?|rang|knock(?:s|ing|ed)?|buzz(?:es|ing|ed)?)\s+(?:on\s+|at\s+)?(?:my|the|our)\s+(?:door\s*bell|bell|buzzer|door|window)\b`, 'g');
  for (const m of t.matchAll(RING)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    const night = /\b(?:midnight|at\s+night|in\s+the\s+night|\d\s*(?:am|a\.m\.)|3\s*a\.?m|2\s*a\.?m|4\s*a\.?m|every\s+(?:night|day)|all\s+night|late\s+at\s+night|again\s+and\s+again|keeps?|kept)\b/.test(s);
    if (!night || quiet(m.index, m.index + m[0].length) || HARMLESS_PURPOSE.test(s) || PROFESSION.test(s)) continue;
    push(m, 'fright');
    break;
  }
  // A stranger in a private room.
  for (const m of t.matchAll(ROOM)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(Math.max(0, a - 40), b);
    if (ROOM_QUIET.test(s) || PROFESSION.test(s) || quiet(m.index, m.index + m[0].length)) continue;
    push(m, 'room');
    break;
  }
  for (const m of t.matchAll(INTRUDER)) {
    const [a, b] = sentenceAt(t, m.index, m.index + m[0].length);
    const s = t.slice(a, b);
    if (ROOM_QUIET.test(s) || /\b(?:movie|film|show|book|story|dream|alarm\s+company|window\s+cleaner)\b/.test(s)) continue;
    push(m, 'room');
    break;
  }
  return out;
}
