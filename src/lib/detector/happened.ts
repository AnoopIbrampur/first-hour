import { mapRange, quoteFor, type Normalized } from './normalize';
import type { Hit } from './types';

/**
 * Already happened. The person (or someone they care for) gave, read out, sent, paid or
 * typed something to an outsider, or an outsider then took or moved something. This is
 * about the past, so the advice is about what to do first, not whether to answer.
 * Everyday handovers to people you know (pharmacist, nurse, plumber, your own bank app,
 * your daughter) have no outsider in them and do not match.
 */

const SUBJECT = String.raw`(?:i|we|she|he|they|mum|mom|dad|grandma|grandpa|nana|papa|my (?:\w+ ){0,2}?(?:mother|father|mum|mom|dad|wife|husband|aunt|uncle|sister|brother|neighbou?r|friend|grandmother|grandfather|parent|parents|son|daughter)|the resident|resident|the client|[a-z]+ (?:\w+ )?(?:said|told me))`;
const GAVE = String.raw`(?:told(?=\s+(?:him|her|them|the\s+\w+|a\s+\w+)\s+(?:my|his|her|their|our|the)\b)|gave|given|give|read(?: back| out)?|sent|send|paid|pay|wired|wire|bought|buy|mailed|handed|hand|shared|typed|entered|put in|punched in|clicked|opened|let|allowed|installed|downloaded|signed in|logged in|log(?:ged)? on|withdrew|took out|deposited|transferred|purchased|forwarded|provided|read)`;
// The secret itself, not a word before another noun ("password manager").
const NOT_MORE = String.raw`(?!\s+(?:manager|app|apps|book|hint|hints|policy|protected|tips?|advice|rules?|vault|safe|keeper))`;
const ITEM = String.raw`(?:card number|account number|(?:bank|debit|credit|atm) cards?|code|codes|password|passcode|pin|one.time|login|log.?in|card|cards|account|routing|ssn|social security|id number|details|number|numbers|digits|money|cash|savings|dollars|funds|\$\s?\d[\d,.]*|\d[\d,]{2,}|gift ?cards?|bitcoin|crypto|check|cheque|wire|access|control|screen|computer|laptop|phone|link|info|information|photo|passport|licen[cs]e|ticket)`;
// Who received it: someone unknown, a caller, or a site reached through a link.
const OUTSIDER = String.raw`(?:(?:crypto|bitcoin) (?:machine|atm|kiosk)|the (?:man|woman|guy|lady|gentleman|caller|agent|officer|technician|scammer|stranger|person|people|crooks?|fraudsters?|representative|rep|salesman|courier|driver|worker|workers|men|women)|a (?:man|woman|guy|lady|stranger|caller|person|courier|driver|company|website|site|number)|them|those (?:people|men|guys)|someone|somebody|strangers?|an? (?:unknown|unfamiliar)|(?:that|the|this|a) (?:link|website|site|web page|page|form|text|email|message)|(?:the )?number (?:on|in|from) the (?:screen|text|email|message|pop.?up|letter)|unknown (?:company|number|person|caller|site)|(?:tech )?support|someone who (?:called|texted|emailed|rang|knocked)|him|her)`;
const BY_HIGH = String.raw`(?:(?:bank|debit|credit|atm) cards?|code|codes|password|passcode|pin|one.time|login|log.?in|card number|account number|routing|ssn|social security|id number|digits?|savings|cash|gift ?cards?|bitcoin|crypto|wire|wired|remote|access|control|screen|computer|laptop|courier|\$\s?\d[\d,.]*|\d[\d,]{2,}|dollars|money)`;
// What an outsider did afterwards.
const THEY_DID = String.raw`(?:moved|took|emptied|drained|stole|wiped|transferred|withdrew|changed|locked|charged|cleared|siphoned|spent)`;
const MINE = String.raw`(?:my|her|his|our|their|the|all (?:my|her|his|our|their)|every)`;
const THINGS = String.raw`(?:savings|money|funds|account|accounts|balance|password|passwords|cash|pension|retirement|card|cards|computer|laptop|files|photos|login|logins|\$\s?\d[\d,.]*|\d[\d,]{2,})`;

// Words right before the verb that make it not a fact: "if I gave", "never gave", "did not give".
const HEDGE = /\b(?:if|should|would|could|unless|whether|never|nearly|almost|about to|going to|do not|don't|when you|what if|did not|didn't|not|can|will|must|to)\s*(?:\w+\s+)?$/;
// Everyday payments and people the person knows. These are not handovers to an outsider.
// A stranger claiming to be a relative is still a stranger.
const CLAIM = /\b(?:said|says|claim\w*|pretend\w*|pos(?:e|ed|ing)|pretended|who (?:called|texted|rang))\b/;
const ORDINARY = /\b(?:rides?|uber|lyft|taxi|subscriptions?|streaming|as usual|as always|we always use|always use|pharmacy|pharmacist|groceries|grocery|rent|years ago|long ago|decades? ago|last year|wi-?fi|my own|myself|appointment|nurse|doctor|dentist|plumber|teller|my (?:son|daughter|grandson|granddaughter|wife|husband|sister|brother|mum|mom|dad)|restaurant|waiter|cashier|cab|bus driver)\b/;

function toHit(n: Normalized, id: string, weight: number, lo: number, hi: number): Hit | undefined {
  const mapped = mapRange(n, lo, hi);
  const range = quoteFor(n.original, mapped.start, mapped.end);
  if (range.end <= range.start) return undefined;
  return {
    id,
    group: 'impersonation',
    title: 'Something may already have been shared or paid',
    explanation: 'It reads as if a code, details or money may already have gone to someone who should not have them. Acting quickly can limit the harm.',
    quote: range.quote,
    start: range.start,
    end: range.end,
    weight,
    hard: true,
  };
}

const GIVE_RE = new RegExp(String.raw`\b${SUBJECT}\b[^.!?\n]{0,40}?\b${GAVE}\b[^.!?\n]{0,70}?\b${OUTSIDER}\b[^.!?\n]{0,50}?\b${ITEM}\b${NOT_MORE}|\b${SUBJECT}\b[^.!?\n]{0,40}?\b${GAVE}\b[^.!?\n]{0,60}?\b${ITEM}\b${NOT_MORE}[^.!?\n]{0,50}?\b(?:to|for|with|into|on)\s+${OUTSIDER}\b`, 'g');
const DID_RE = new RegExp(String.raw`\b(?:he|she|they|the (?:man|woman|guy|caller|agent|scammer|crooks?)|someone|somebody)\b[^.!?\n]{0,25}?\b${THEY_DID}\b[^.!?\n]{0,25}?\b${MINE}\s+(?:\w+\s+)?${THINGS}\b`, 'g');
const HIGH_RE = new RegExp(String.raw`\b${BY_HIGH}\b`);

// Losses stated as facts: "They got into my bank account", "$2,000 is missing from my
// checking account", "I lost all my savings".
const LOSS_RE = new RegExp(
  String.raw`\b(?:they|he|she|someone|somebody|the (?:man|caller|scammers?))\s+(?:got|broke|logged)\s+(?:into|in to)\s+(?:my|her|his|our)\s+(?:\w+\s+)?(?:account|accounts|computer|email|phone|laptop)\b|(?:\$\s?\d[\d,.]*|\d[\d,]{2,}\s+dollars|money|funds|savings)\s+(?:is|are|was|were|went|has gone|have gone)?\s*(?:missing|gone|stolen|taken)\b[^.!?\n]{0,30}\b(?:account|checking|savings|card)\b|\b(?:i|we|she|he|my \w+)\s+(?:lost|had taken|had stolen)\s+(?:all|everything|most)(?: of)?\s+(?:my|her|his|our|the)\s+(?:\w+\s+)?(?:savings|money|retirement|pension|funds)\b|\b(?:my|her|his|our)\s+(?:\w+\s+)?(?:account|accounts)\s+(?:is|was|were|are)\s+(?:empty|emptied|drained|cleared)\b`,
  'g',
);

// "I think I got scammed", "Did I get tricked?": the person suspects it already happened.
const SCAM_WORDS = String.raw`(?:scammed|tricked|conned|cheated|defrauded|swindled|fooled|hacked|ripped\s+off|taken\s+advantage\s+of|a\s+scam|a\s+victim)`;
const SELF_REPORT = new RegExp(
  String.raw`\b(?:i|we|my\s+\w+)\s+(?:think|thought|believe|feel|suspect|fear|am\s+afraid|'m\s+afraid|am\s+worried|'m\s+worried|am\s+sure|'m\s+sure|know)\b[^.!?
]{0,30}?\b(?:got|been|was|were|am|fell\s+for|being)\s+(?:\w+\s+)?${SCAM_WORDS}|\b(?:did|was|am|were|have|had)\s+(?:i|we)\s+(?:just\s+)?(?:get\s+|being\s+|been\s+|just\s+)?${SCAM_WORDS}|\b(?:i|we)\s+(?:may|might|could)\s+(?:have\s+)?(?:been|got|gotten)\s+${SCAM_WORDS}|\b(?:i|we)\s+(?:think|believe|suspect|feel\s+like|am\s+afraid|'m\s+afraid|fear|worry)\s+(?:that\s+)?(?:\w+\s+){0,3}?(?:took\s+me\s+for\s+a\s+ride|ripped\s+me\s+off|conned\s+me|fleeced\s+me|duped\s+me|played\s+me|took\s+advantage\s+of\s+me|swindled\s+me|cheated\s+me|tricked\s+me|scammed\s+me|fooled\s+me|hoodwinked\s+me)\b|\b(?:took\s+me\s+for\s+a\s+ride|ripped\s+me\s+off|fleeced\s+me|duped\s+me|hoodwinked\s+me|bamboozled\s+me)\b|\bfell\s+for\s+a\s+scam\b|\b(?:someone|somebody|the\s+caller|that\s+caller|a\s+man|a\s+woman)\s+(?:may\s+have\s+|just\s+)?(?:scammed|tricked|conned|cheated|swindled|defrauded)\s+(?:me|us)\b|\b(?:i|we)\s+(?:got|was|were)\s+(?:just\s+)?(?:scammed|tricked|conned|swindled|hacked)\b`,
  'g',
);

export function runHappened(n: Normalized): Hit[] {
  const hits: Hit[] = [];
  const t = n.text;
  for (const m of t.matchAll(SELF_REPORT)) {
    if (HEDGE.test(t.slice(Math.max(0, m.index - 14), m.index)) || /\b(?:almost|nearly|didn't|did not|never|not)\b/.test(m[0])) continue;
    const h = toHit(n, 'happened', 0.5, m.index, m.index + m[0].length);
    if (h) {
      hits.push(h);
      break;
    }
  }
  for (const m of t.matchAll(GIVE_RE)) {
    const s = m.index;
    const e = s + m[0].length;
    const verb = new RegExp(String.raw`\b${GAVE}\b`).exec(m[0]);
    const vs = s + (verb?.index ?? 0);
    if (HEDGE.test(t.slice(Math.max(0, vs - 18), vs))) continue;
    // Look at the whole sentence for everyday payments and known people.
    let a = s;
    while (a > 0 && !/[.!?\n]/.test(t[a - 1] ?? '')) a--;
    let b = e;
    while (b < t.length && !/[.!?\n]/.test(t[b] ?? '')) b++;
    const sentence = t.slice(a, b);
    if (ORDINARY.test(sentence) && !CLAIM.test(sentence)) continue;
    const high = HIGH_RE.test(t.slice(s, e + 25));
    const h = toHit(n, high ? 'happened_high' : 'happened', high ? 0.85 : 0.5, s, e);
    if (h) {
      hits.push(h);
      break;
    }
  }
  const more = [DID_RE, LOSS_RE];
  for (const re of more) {
    for (const m of t.matchAll(re)) {
      const s = m.index;
      if (HEDGE.test(t.slice(Math.max(0, s - 18), s))) continue;
      // Something taken from the person's money or accounts is serious in itself.
      const h = toHit(n, 'happened_high', 0.85, s, s + m[0].length);
      if (h) {
        hits.push(h);
        break;
      }
    }
  }
  return hits;
}
