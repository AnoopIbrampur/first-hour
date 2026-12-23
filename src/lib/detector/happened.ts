import { isNegated } from './match';
import { mapRange, type Normalized } from './normalize';
import type { Hit } from './types';

/**
 * Already happened. The person (or someone they care for) gave, read out, sent, paid or
 * typed something to an outsider, or an outsider then took or moved something. This is
 * about the past, so the advice is about what to do first, not whether to answer.
 * Everyday handovers to people you know (pharmacist, nurse, plumber, your own bank app,
 * your daughter) have no outsider in them and do not match.
 */

const SUBJECT = String.raw`(?:i|we|she|he|they|mum|mom|dad|grandma|grandpa|nana|papa|my (?:\w+ ){0,2}?(?:mother|father|mum|mom|dad|wife|husband|aunt|uncle|sister|brother|neighbou?r|friend|grandmother|grandfather|parent|parents|son|daughter)|the resident|resident|the client|[a-z]+ (?:\w+ )?(?:said|told me))`;
const GAVE = String.raw`(?:gave|given|give|read(?: back| out)?|sent|send|paid|pay|wired|wire|bought|buy|mailed|handed|hand|told|shared|typed|entered|put in|punched in|clicked|opened|let|allowed|installed|downloaded|signed in|logged in|log(?:ged)? on|withdrew|took out|deposited|transferred|purchased|forwarded|provided|read)`;
const ITEM = String.raw`(?:code|codes|password|passcode|pin|one.time|login|log.?in|card|cards|card number|account|account number|routing|ssn|social security|id number|details|number|numbers|digits|money|cash|savings|dollars|funds|\$\s?\d[\d,.]*|\d[\d,]{2,}|gift ?cards?|bitcoin|crypto|check|cheque|wire|access|control|screen|computer|laptop|phone|link|info|information|photo|passport|licen[cs]e|ticket)`;
// Who received it: someone unknown, a caller, or a site reached through a link.
const OUTSIDER = String.raw`(?:(?:crypto|bitcoin) (?:machine|atm|kiosk)|the (?:man|woman|guy|lady|gentleman|caller|agent|officer|technician|scammer|stranger|person|people|crooks?|fraudsters?|representative|rep|salesman|courier|driver|worker|workers|men|women)|a (?:man|woman|guy|lady|stranger|caller|person|courier|driver|company|website|site|number)|them|those (?:people|men|guys)|someone|somebody|strangers?|an? (?:unknown|unfamiliar)|(?:that|the|this|a) (?:link|website|site|web page|page|form|text|email|message)|(?:the )?number (?:on|in|from) the (?:screen|text|email|message|pop.?up|letter)|unknown (?:company|number|person|caller|site)|(?:tech )?support|someone who (?:called|texted|emailed|rang|knocked))`;
const BY_HIGH = String.raw`(?:code|codes|password|passcode|pin|one.time|login|log.?in|card number|account number|routing|ssn|social security|id number|digits?|savings|cash|gift ?cards?|bitcoin|crypto|wire|wired|remote|access|control|screen|computer|laptop|courier|\$\s?\d[\d,.]*|\d[\d,]{2,}|dollars|money)`;
// What an outsider did afterwards.
const THEY_DID = String.raw`(?:moved|took|emptied|drained|stole|wiped|transferred|withdrew|changed|locked|charged|cleared|siphoned|spent|opened)`;
const MINE = String.raw`(?:my|her|his|our|their|the|all (?:my|her|his|our|their)|every)`;
const THINGS = String.raw`(?:savings|money|funds|account|accounts|balance|password|passwords|cash|pension|retirement|card|cards|computer|laptop|files|photos|login|logins|\$\s?\d[\d,.]*|\d[\d,]{2,})`;

const HEDGE = /\b(?:if|should|would|could|before|unless|whether|never|nearly|almost|about to|going to|do not|don't|when you|what if|did not|didn't|not)\b/;

interface Found {
  start: number;
  end: number;
}

function toHit(n: Normalized, id: string, weight: number, lo: number, hi: number): Hit | undefined {
  if (hi - lo > 220) hi = lo + 220;
  const range = mapRange(n, lo, hi);
  if (range.end <= range.start) return undefined;
  return {
    id,
    group: 'impersonation',
    title: 'Something may already have been shared or paid',
    explanation: 'It reads as if a code, details or money may already have gone to someone who should not have them. Acting quickly can limit the harm.',
    quote: n.original.slice(range.start, range.end),
    start: range.start,
    end: range.end,
    weight,
    hard: true,
  };
}

const GIVE_RE = new RegExp(String.raw`\b${SUBJECT}\b[^.!?\n]{0,40}?\b${GAVE}\b[^.!?\n]{0,70}?\b${OUTSIDER}\b[^.!?\n]{0,50}?\b${ITEM}\b|\b${SUBJECT}\b[^.!?\n]{0,40}?\b${GAVE}\b[^.!?\n]{0,60}?\b${ITEM}\b[^.!?\n]{0,50}?\b(?:to|for|with|into|on)\b[^.!?\n]{0,20}?\b${OUTSIDER}\b`, 'g');
const DID_RE = new RegExp(String.raw`\b(?:he|she|they|the (?:man|woman|guy|caller|agent|scammer|crooks?)|someone|somebody|it)\b[^.!?\n]{0,25}?\b${THEY_DID}\b[^.!?\n]{0,25}?\b${MINE}\s+(?:\w+\s+)?${THINGS}\b`, 'g');
const HIGH_RE = new RegExp(String.raw`\b${BY_HIGH}\b`);

export function runHappened(n: Normalized): Hit[] {
  const hits: Hit[] = [];
  const t = n.text;
  let high = false;
  let any: Found | undefined;
  for (const m of t.matchAll(GIVE_RE)) {
    const s = m.index;
    const e = s + m[0].length;
    // Read the stretch before the verb for "if", "never", "did not".
    const verb = new RegExp(String.raw`\b${GAVE}\b`).exec(m[0]);
    const vs = s + (verb?.index ?? 0);
    const before = t.slice(Math.max(0, s - 30), vs);
    if (HEDGE.test(before) || isNegated(t, vs, vs + 1)) continue;
    any = any ?? { start: s, end: e };
    if (HIGH_RE.test(m[0])) high = true;
    const h = toHit(n, high ? 'happened_high' : 'happened', high ? 0.85 : 0.5, s, e);
    if (h) {
      hits.push(h);
      break;
    }
  }
  for (const m of t.matchAll(DID_RE)) {
    const s = m.index;
    if (HEDGE.test(t.slice(Math.max(0, s - 30), s + 5))) continue;
    // Something taken from the person's money or accounts is serious in itself.
    const h = toHit(n, 'happened_high', 0.85, s, s + m[0].length);
    if (h) hits.push(h);
    break;
  }
  return hits;
}
