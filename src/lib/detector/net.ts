import { inWarning, isNegated } from './match';
import { mapRange, quoteFor, type Normalized } from './normalize';
import type { Hit } from './types';

/**
 * The wide net. The specific signals and concepts look for known scam shapes and give HIGH.
 * This layer looks for the bare shape of every scam: an OUTSIDER asks you to do something
 * (ASK) that involves something of yours (VALUE), or an unexpected STORY (a problem, a
 * prize) comes with an ASK and a VALUE, link or phone number. It only ever says "be careful",
 * so it uses wide word families on purpose. Two families alone give nothing.
 *
 * Every family is a plain list. Add a word only if it belongs to the family whatever
 * message made you think of it.
 */

/** OUTSIDER: who is asking. Institutions, officials, tech brands, couriers, strangers, online friends. */
const OUTSIDER = [
  // institutions and officials
  'bank', 'credit union', 'fraud (?:team|department|unit|office)', 'security (?:team|department|office)', 'irs', 'ssa',
  'social security', 'medicare', 'medicaid', 'government', 'agency', 'federal', 'treasury', 'court', 'county', 'city hall',
  'sheriff', 'police', 'officer', 'deputy', 'detective', 'agent', 'investigator', 'marshal', 'inspector', 'attorney',
  'lawyer', 'judge', 'clerk', 'immigration', 'customs', 'revenue', 'collector', 'collections', 'insurance', 'insurer',
  'utility', 'electric company', 'water company', 'cable company', 'phone company', 'provider', 'company', 'department',
  'administration', 'representative', 'specialist',
  // tech and brands
  'support', 'help ?desk', 'technician', 'tech', 'engineer', 'microsoft', 'windows', 'apple', 'amazon', 'google', 'paypal',
  'netflix', 'geek squad', 'norton', 'mcafee', 'facebook', 'instagram', 'whatsapp', 
  // delivery and tradespeople at the door
  'courier', 'delivery', 'driver', 'runner', 'messenger', 'fedex', 'ups', 'usps', 'dhl', 'contractor', 'roofer', 'worker',
  'workers', 'crew', 'salesman', 'salesperson', 'plumber', 'electrician', 'inspector',
  // commerce and work
  'seller', 'buyer', 'landlord', 'owner', 'recruiter\\w*', 'employer', 'hiring', 'job offer', 'data entry', 'interviewer', 'manager', 'boss', 'ceo', 'supervisor',
  'listing', 'marketplace', 'breeder', 'puppy', 'kitten', 'adoption', 'apartment', 'flat',
  // faith, charity, prizes
  'pastor', 'priest', 'minister', 'church', 'charity', 'foundation', 'fund', 'veterans', 'donation', 'lottery',
  'sweepstakes', 'raffle', 'prize', 'rewards?', 'committee', 'organi[sz]ation',
  // strangers and online friends
  'stranger', 'someone', 'somebody', 'a man', 'a woman', 'a guy', 'a lady', 'the man', 'the woman', 'the lady', 'the guy',
  'the caller', 'caller', 'unknown (?:sender|number|person)', 'online (?:friend|boyfriend|girlfriend|partner)',
  'boyfriend', 'girlfriend', 'sweetheart', 'admirer', 'widow(?:er)?', 'colonel', 'prince', 'banker', 'broker', 'adviser',
  'advisor', 'trader', 'nurse', 'new friend',
  'gentleman', 'men', 'man', 'woman', 'women', 'guy', 'lady', 'it(?:.s| is) your \\w+', 'this is your \\w+', 'clinic', 'roofing', 'council', 'fbi', 'cyber', 'federal agent', 'finance office', 'secretary', 'telegram', 'fraud (?:\\w+ )?(?:team|department|unit|office)', 'zelle', 'venmo', 'cash ?app', 'firm', 'law firm', 'barrister', 'solicitor', 'executor', 'estate agent', 'young (?:man|woman)', 'friendly (?:man|woman|young man)', 'surgeon', 'doctor', 'soldier', 'general', 'engineer', 'pilot', 'online (?:contact|acquaintance|match)', '(?:man|woman|person|guy|lady) (?:i|she|he|they) met', 'volunteers?', 'firefighters?', 'handyman', 'paver', 'tree (?:surgeon|man|service)', 'solicitors?', 'the (?:man|woman|guy|lady|people) (?:who|at)', 'telemarketer', 'agency', 'bureau', 'treasury', 'reserve', 'exchange', 'platform', 'broker\\w*', 'auditor', 'hr', 'hiring manager', 'company',
].join('|');

/** ASK: what they want done, in every tense. */
const ASK = [
  'want(?:s|ed|ing)?', 'need(?:s|ed|ing)?', 'ask(?:s|ed|ing)?', 'tell(?:s|ing)?', 'told', 'must', 'have to', 'has to', 'had to',
  'should', 'requir\\w+', 'request\\w*', 'demand\\w*', 'insist\\w*', 'urg\\w+', 'help(?:s|ed|ing)? (?:me|us|him|her|them)',
  'favou?r', 'cover', 'lend', 'loan', 'borrow', 'pay\\w*', 'paid', 'send\\w*', 'sent', 'wir(?:e|ed|es|ing)', 'transfer\\w*',
  'buy\\w*', 'bought', 'purchas\\w+', 'read(?:ing)? (?:out|me|him|her|them|it)?', 'shar(?:e|ed|es|ing)', 'giv(?:e|es|ing)',
  'gave', 'provid\\w+', 'confirm', 'confirms', 'confirming', 'verify', 'verifies', 'verifying', 'update', 'updates', 'updating', 'click\\w*', 'tapp?\\w*', 'install\\w*', 'download\\w*',
  'let (?:him|her|them|us) in', 'log(?:ged|ging)? ?in', 'sign(?:ed|ing)? ?in', 'enter\\w*', 'typ(?:e|ed|ing)', 'hand(?:s|ed|ing)? over',
  'collect\\w*', 'pick(?:s|ed|ing)? up', 'deposit\\w*', 'withdr\\w+', 'forward\\w*', 'repl(?:y|ied|ying)', 'respond\\w*',
  'accept(?:s|ed|ing)?', 'decid\\w+', 'order (?:now|today|yours|online)', 'monitor', 'scan\\w*', 'submit\\w*', 'offer(?:s|ed|ing)?', 'fix(?:ed|ing)?', 'quot(?:e|ed|ing)', 'kindly', 'sold', 'help\\w* (?:my|your|his|her|our) \\w+', 'bill(?:s|ed|ing)', 'push\\w*', 'pledg\\w+', 'prov(?:e|ed)', 'due', 'attached', 'invest\\w*', 'mov(?:e|ed|ing)', 'put', 'claim\\w*', 'release', 'sell\\w*', 'trad(?:e|ed|ing)', 'keep', 'must (?:be )?paid', 'owe\\w*', 'get(?:ting)?', 'allow\\w*', 'hold', 'secure', 'protect\\w*', 'donat\\w+', 'give', 'support', 'sponsor\\w*', 'fill\\w*', 'call(?:s|ed|ing)? (?:back|now|us)', 'contact\\w* (?:us|me)', 'reschedule',
].join('|');

/** VALUE: money in any form, identity numbers, codes, passwords, access to a device or account. */
const VALUE = [
  'cash', 'money', 'funds', 'dollars', 'bucks', '\\$\\s?\\d[\\d,.]*', '\\d[\\d,]*\\s+(?:dollars|bucks|usd)', 'thousand', 'hundreds?', 'fees?',
  'taxes', 'tax', 'deposit', 'payments?', 'balance', 'savings', 'bill', 'invoice', 'charges?', 'fines?', 'bail', 'bond',
  'flight', 'ticket', 'fare', 'rent', 'tuition', 'gift ?cards?', 'cards?', 'prepaid', 'vouchers?', 'bitcoin', 'crypto\\w*',
  'wallet', 'cheques?', 'refund', 'loans?', 'accounts?', 'routing', 'ssn', 'social security',
  'insurance (?:number|id)', 'date of birth', 'passport', 'licen[sc]e', 'password', 'pin', 'codes?', 'passcode', 'digits',
  '(?:card|account|routing|social security|security|confirmation|verification|pin|phone|cell) numbers?', 'username', 'log ?in', 'credentials', 'screens?', 'computer', 'laptop', 'device', 'remote', 'access',
  'bank details', 'details', 'information', 'pledges?', 'monthly', 'million', 'billion', 'id', 'copy of (?:your|an?|the) \\w+', 'next of kin', 'verification payment', 'fees?', 'vouchers?', 'licen[cs]es?', '(?<![-./:\\d$])(?!(?:19|20)\\d\\d\\b)\\d{1,3},\\d{3}(?![-./:\\d])', '(?<![-./:\\d$])(?!(?:19|20)\\d\\d\\b)\\d{3,6}(?![-./:\\d])', 'insurance', 'processing', 'shipping', 'customs', 'duty', 'duties', 'savings', 'pension', 'retirement', 'nest egg', 'life savings', 'investment', 'portfolio', 'coins?', 'tokens?', 'usdt', 'btc', 'ethereum', 'bitcoin atm', 'kiosk', 'photos?', 'videos?', 'pictures?', 'footage', 'starter kit', 'kit', 'equipment', 'materials', 'supplies', 'training', 'background check', 'membership', 'subscription', 'booking', 'security deposit', 'first month', 'upfront', 'up front', 'in advance', 'deposit', 'medicare (?:number|card|id)', 'member id', 'ssn', 'zelle', 'venmo', 'cash ?app', 'western union', 'moneygram', 'money orders?', 'jewel\\w*', 'valuables', 'purse', 'went missing',
  'title', 'deed', 'mortgage', 'property', '\\d+k', '(?:for|owed?|costs?|only|total|fee of|charge of)\\s+\\$?\\d[\\d,]{1,}', '\\d[\\d,]{2,}\\s+for', '(?:\\w+[- ])?digits?',
].join('|');

/** STORY: an unexpected problem, danger, prize or gain. */
const STORY = [
  'problem', 'trouble', 'emergency', 'accident', 'crash\\w*', 'wreck\\w*', 'hospital', 'jail', 'arrest\\w*',
  'warrant', 'drugs?', 'evidence', 'investigation', 'crime', 'criminal', 'fraud\\w*', 'hack\\w+', 'compromised', 'virus',
  'infected', 'malware', 'suspend\\w*', 'frozen', 'locked', 'blocked', 'expired', 'expiring', 'cancell?ed', 'overdue',
  'unpaid', 'past due', 'owe[sd]?', 'penalt\\w+', 'lien', 'seiz\\w+', 'stuck', 'stranded', 'abroad', 'overseas', 'customs',
  'visa', 'won\\b(?!\')', 'winner', 'lottery', 'inheritance', 'reward', 'rebate', 'selected', 'chosen', 'exclusive', 'guaranteed',
  'returns', 'profits?', 'safe account', 'secure account', 'protected account', 'new account', 'compromised account', 'blackmail\\w*', 'extort\\w*', 'embarrass\\w*', 'expose', 'leak\\w*', 'post (?:them|it|those)', 'send (?:them|it|those) to', 'recorded', 'webcam', 'second prize', 'estate', 'beneficiary', 'next of kin', 'heir', 'the late (?:mr|mrs|dr|engr|prof|sir|lord)\\b', 'duplicate charge', 'test charges?', 'loose', 'price would', 'pending', 'verification', 'release the funds', 'guess who', 'sounded odd', 'voice (?:was|sounded)', 'awaiting', 'return to sender', 'redeliver\\w*', 'address confirmation', 'avoid (?:return|fees?|penalt\\w+|suspension|closure)', 'missed (?:a |your )?(?:delivery|parcel|package)', 'investigated', 'passports', 'recover\\w*', 'lost (?:my|his|her) phone', 'my number is different', 'dead', 'prize', 'claim\\w*', 'free (?:gift|test|kit|brace|trial|sample)', 'genetic test', 'supplements?', 'cure[sd]?', 'treatment', 'mystery shopper', 'reship\\w*', 'work from home', 'no experience', 'without (?:an )?interview', 'mix-?up', 'overpa\\w+', 'refund', 'cash only', 'noticed (?:your|a|the|some)', 'leftover', 'loose', 'damage', 'renewal', 'new bank details', 'changed (?:our |its |their )?banks?', 'wire', 'viewing', 'sight unseen', 'out of (?:the )?country', 'keys? (?:will be )?(?:mailed|sent|posted)', 'insider', "can't lose", 'cannot lose', 'risk-?free', 'monthly (?:return|income|profit)', 'trading', 'withdrawal', 'withdraw', 'tax(?:es)? (?:to|before|must)', 'something (?:bad |terrible )?(?:might|could|may|will) happen', 'doubl\\w+', 'opportunity', 'invest\\w*', 'deadline',
  'not you', "wasn't you", 'wrong number', 'by mistake', 'stolen', 'kidnap\\w*', 'threat\\w*', 'unauthori[sz]ed',
  'suspicious', 'damaged', 'never ordered', 'press 1', 'new (?:phone|number)', "number i don't know", "didn't sound like", 'stealing', 'risk of', 'sold', 'miracle', 'cure', 'reversed in', 'doctors hate', 'limited stock', 'special discount', 'free trial', "couldn't be delivered", 'could not be delivered', 'undeliverable', 'on hold', 'stopped',
].join('|');

// A link, or a phone number the message tells you to call or text. A number that is only
// given ("my new number is...") is not an ask.
const LINK_OR_NUMBER =
  String.raw`(?:https?:\/\/\S+|www\.\S+|\b(?:[a-z0-9-]+\.)+(?:com|net|org|info|biz|io|co|xyz|top|click|link|live|shop|online|site|store|app|example|test)\b|\b(?:call|text|dial|phone|ring|contact|reach|press)\w*\s+(?:us\s+|me\s+)?(?:at\s+|on\s+)?(?:\d{3}[-. ]\d{3}[-. ]\d{4}|\d{3}[-. ]\d{4})\b)`;

const LURE_RE = /\b(?:is\s+(?:that|this)\s+you|you\s+won't\s+believe|look\s+what|see\s+who|who\s+is\s+this|can't\s+believe)\b/g;
const FAMILY_VOICE = /guess\s+who|sounded\s+odd|voice\s+(?:was|sounded)/;
const re = (alts: string) => new RegExp(String.raw`\b(?:${alts})\b`, 'g');
const OUTSIDER_RE = re(OUTSIDER);
const ASK_RE = re(ASK);
const VALUE_RE = re(VALUE);
const STORY_RE = re(STORY);
const LINK_RE = new RegExp(LINK_OR_NUMBER, 'g');

/** Plain ordinary context that a clearly known relationship or finished business brings. */
const SHORT_WORDS = 60;

interface Unit {
  start: number;
  end: number;
}

function windows(text: string): Unit[] {
  const words = (text.match(/\S+/g) ?? []).length;
  if (words < SHORT_WORDS) return [{ start: 0, end: text.length }];
  const units: Unit[] = [];
  for (const m of text.matchAll(/(?:[^.!?\n]|\.(?=\d))+/g)) if (m[0].trim()) units.push({ start: m.index, end: m.index + m[0].length });
  return units.map((u, i) => ({ start: u.start, end: units[i + 1]?.end ?? u.end }));
}

interface Found {
  start: number;
  end: number;
}

function first(n: Normalized, regex: RegExp, w: Unit, negCheck: boolean, apart?: Found): Found | undefined {
  const slice = n.text.slice(w.start, w.end);
  for (const m of slice.matchAll(regex)) {
    const s = w.start + m.index;
    const e = s + m[0].length;
    // The same word cannot play two roles ("payment" is not both the ask and the value).
    if (apart && s < apart.end && apart.start < e) continue;
    // "we moved my savings", "I gave the driver my card": the speaker did it, nobody asked.
    if (negCheck && /(?:^|\s)(?:i|we)\s+(?:\w+\s+)?$/.test(n.text.slice(Math.max(0, s - 20), s)) && /(?:ed|gave|paid|sent|took|bought|told|read)$/.test(m[0])) continue;
    if (negCheck && isNegated(n.text, s, e)) continue;
    return { start: s, end: e };
  }
  return undefined;
}

function toHit(n: Normalized, id: string, title: string, explanation: string, parts: Found[]): Hit | undefined {
  let lo = Math.min(...parts.map((p) => p.start));
  const hi = Math.max(...parts.map((p) => p.end));
  if (inWarning(n.text, lo, hi, true)) return undefined;
  const mapped = mapRange(n, lo, hi);
  const range = quoteFor(n.original, mapped.start, mapped.end);
  if (range.end <= range.start) return undefined;
  lo = range.start;
  return {
    id,
    group: 'impersonation',
    title,
    explanation,
    quote: range.quote,
    start: range.start,
    end: range.end,
    weight: NET_WEIGHT,
    hard: false,
  };
}

/** Alone this is a "check first", never a "high". */
export const NET_WEIGHT = 0.42;

export function runNet(n: Normalized): Hit[] {
  const wins = windows(n.text);
  let a: Hit | undefined;
  let b: Hit | undefined;
  for (const w of wins) {
    if (!a) {
      const who = first(n, OUTSIDER_RE, w, false);
      const ask = who && first(n, ASK_RE, w, true, who);
      const val = ask && first(n, VALUE_RE, w, true, ask);
      if (who && ask && val) {
        a = toHit(n, 'net_outsider', 'Someone you may not know wants money or details', 'Someone outside your circle is asking you to do something with your money, details or device. Check before you act.', [who, ask, val]);
      }
    }
    if (!b) {
      const story = first(n, STORY_RE, w, false);
      const ask = story && first(n, ASK_RE, w, true, story);
      // A family voice story ("guess who", "my voice sounds odd") needs an ask but not an amount.
      const familyVoice = story && FAMILY_VOICE.test(n.text.slice(story.start, story.end));
      const val = ask && (first(n, VALUE_RE, w, true, ask) ?? first(n, LINK_RE, w, false) ?? (familyVoice ? ask : undefined));
      if (story && ask && val) {
        b = toHit(n, 'net_story', 'A problem or prize that needs you to act', 'A sudden problem, danger or prize that comes with a request is how many scams start. Check before you act.', [story, ask, val]);
      }
    }
    if (!b) {
      // A curiosity lure with a link: "Is that you in this video?"
      const lure = first(n, LURE_RE, w, false);
      const link = lure && first(n, LINK_RE, w, false);
      if (lure && link) b = toHit(n, 'net_story', 'A problem or prize that needs you to act', 'A message that teases you into opening a link is how many scams start. Check before you act.', [lure, link]);
    }
    if (a && b) break;
  }
  return [a, b].filter((h): h is Hit => h !== undefined);
}
