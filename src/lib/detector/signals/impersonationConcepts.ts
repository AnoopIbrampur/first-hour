import type { Concept } from '../concepts';
import { RELATIVE, r } from './shared';

const NEW_NUMBER = String.raw`\b(?:(?:new|different|another|unknown|unfamiliar|other|temporary|strange)\s+(?:phone\s+)?(?:number|line|cell)|number\s+(?:she|he|they|i|you)(?:'d|\s+had)?\s+never\s+seen|(?:old|previous)\s+phone\b[^.!?\n]{0,15}\b(?:broke\w*|lost|dead|died|stolen|damaged|fell|cracked)|phone\s+(?:broke|is\s+broken|died|fell|got\s+(?:lost|broken|stolen|wet)))\b`;

/**
 * Impersonation concepts: who claims to be whom, and what trouble they describe.
 */
export const impersonationConcepts: Concept[] = [
  {
    // A relative writes from a number you do not know.
    id: 'family_new_number_concept',
    group: 'impersonation',
    title: 'Says it is a relative writing from a new number',
    explanation: '"New number" messages are how scammers pretend to be a child or grandchild.',
    // A new number on its own is common and harmless. It matters when money is asked for.
    weight: 0.3,
    roles: [
      r(String.raw`\b(?:text\w*|messag\w+|call\w*|rang|phon\w+|wrote|email\w*|hi|hello)\b`),
      r(String.raw`\b${RELATIVE}\b`),
      r(NEW_NUMBER),
    ],
  },
  {
    // A relative is in trouble and money, bail or a courier is needed.
    id: 'relative_trouble_money',
    group: 'impersonation',
    title: 'Says someone you love is in trouble and needs money',
    explanation: 'Emergency stories with a request for money are the core of family emergency scams. Call your relative on a number you know.',
    weight: 0.8,
    scope: 'text',
    // Good news about a relative ("she is doing well, bring $20 for flowers") is not an emergency.
    exclude: /\b(?:doing (?:well|fine|great)|is (?:okay|ok|fine|safe|resting)|recover\w*|will be home|no rush|nothing serious)\b/,
    roles: [
      r(String.raw`\b${RELATIVE}\b`),
      r(String.raw`\b(?:crash\w*|accident|wreck\w*|jail|arrest\w*|in\s+a\s+cell|held\s+overnight|bail|hurt|injur\w+|detained|custody|lawyer|attorney|public\s+defender|judge|court|kidnap\w*|hospital)\b`),
      r(String.raw`\b(?:cash|money|funds|payment|wir(?:e|ed|ing)|bail|courier|runner|\$\s?\d[\d,.]{3,}|\d[\d,]{3,}\s+dollars|thousand|gift\s*cards?|settl\w+)\b`),
    ],
  },
  {
    // An authority names a crime, a lien or a warrant against you.
    id: 'authority_crime',
    group: 'impersonation',
    title: 'Says an official has a case, warrant or claim against you',
    explanation: 'Real agencies do not call or text to say you are in trouble and then ask for payment or secrecy.',
    weight: 0.55,
    roles: [
      r(String.raw`\b(?:irs|officer|agent|judge|government|federal|police|sheriff|court|benefits\s+administration|social\s+security|medicare|immigration|tax\s+(?:office|officer)|revenue|investigator|marshal|customs|detective|fbi|dea)\b`),
      r(String.raw`\b(?:warrant|arrest\w*|deport\w*|lien|seiz\w+|foreclos\w+|prosecut\w+|court\s+date|criminal|lawsuit|legal\s+action|indict\w+|money\s+laundering|drug\s+case|used\s+in\s+(?:a\s+)?(?:crime|fraud)|linked\s+to\s+(?:a\s+)?(?:crime|crimes|fraud|drug))\b`),
    ],
  },
  {
    // The caller tells you not to check, with a threat attached.
    id: 'discourages_checking',
    group: 'impersonation',
    title: 'Warns you not to check with anyone',
    explanation: 'Real companies are happy for you to hang up and call them back on a number you already have.',
    weight: 0.5,
    roles: [
      r(String.raw`\bif\s+(?:she|he|they|you|the\s+resident)\s+(?:hung\s+up|hang\s+up|call(?:ed)?\s+(?:back|the\s+(?:bank|company|police))|check(?:ed)?|ask(?:ed)?)\b`),
      r(String.raw`\b(?:shut|cut|cancel|suspend|freez|froze|los|arrest|clos|block|delet)\w*\b`),
    ],
  },
  {
    // Utility cut-off notices are only a threat when payment is demanded.
    id: 'utility_threat_concept',
    group: 'impersonation',
    title: 'Threatens to cut off a utility unless you pay',
    explanation: 'Real utilities do not demand immediate payment by phone, app or prepaid card.',
    weight: 0.65,
    roles: [
      r(String.raw`\b(?:power|electric\w*|gas|water|heat|heating|utility|utilities|cable|internet|service|plug)\b`),
      r(String.raw`\b(?:cut\s+off|shut\w*\s+off|shutoff|stopp\w+|disconnect\w*|turned\s+off|pull\w*\s+the\s+plug|terminat\w+|suspend\w*)\b`),
      r(String.raw`\b(?:unless|until|insist\w*|demand\w*|must|had\s+to|has\s+to|need\w*|told|ask\w*|wants?|wanted)\b[^.!?\n]{0,60}\b(?:pay\w*|wir(?:e|ed|ing)|send\w*|deposit\w*|transfer\w*)\b|\b(?:pay\w*|wir(?:e|ed|ing))\b[^.!?\n]{0,30}\b(?:right\s+now|immediately|today|now)\b`),
    ],
  },
  {
    // An invoice or renewal for something never bought, to be paid by phone or card.
    id: 'invoice_unexpected',
    group: 'impersonation',
    title: 'Bills you for something you did not buy',
    explanation: 'Fake invoices and renewals are used to get your card number. Check your own records.',
    weight: 0.6,
    roles: [
      r(String.raw`\b(?:invoice|renewal|bill|subscription|charge|order|purchase)\b`),
      r(String.raw`\b(?:never|didn't|did\s+not|not\s+expect\w*|no\s+idea|confus\w+|unrecogni[sz]\w+|doesn't\s+remember)\b`),
      r(String.raw`\bpay\w*\b[^.!?\n]{0,30}\b(?:card|phone|call|gift|wire|transfer|link)\b|\b(?:card|phone)\b[^.!?\n]{0,15}\bpayment\b`),
    ],
    exclude: /\b(?:dispute|teller|filed)\b/,
  },
  {
    // A stranger at the door with work nobody asked for, wanting cash first.
    id: 'door_work_cash',
    group: 'impersonation',
    title: 'A stranger offers work and wants cash first',
    explanation: 'Door-to-door repair offers that need cash up front are a common scam.',
    weight: 0.65,
    roles: [
      r(String.raw`\b(?:door|knock\w*|came\s+(?:to|by|saying)|show(?:ed|s)?\s+up|drove\s+up|walked\s+up|stopped\s+by)\b`),
      r(String.raw`\b(?:roof|pipes?|driveway|drive|tar|gutters?|chimney|siding|trees?|repairs?|replace\w*|paving|asphalt|work)\b`),
      r(String.raw`\b(?:cash|deposit|up\s*front|only\s+if\s+(?:she|he|they)\s+paid|no\s+receipt|today\s+only|half)\b`),
    ],
    checkNegation: [2],
  },
  {
    // Pushing to give money or card details to a cause.
    id: 'charity_pressure',
    group: 'impersonation',
    title: 'Pushes hard for a donation or says you pledged',
    explanation: 'Real charities accept no for an answer, and will not insist on card numbers or odd payment methods.',
    weight: 0.55,
    roles: [
      r(String.raw`\b(?:pledg\w+|donat\w+|charity|fund|veterans?|children|relief|cause)\b`),
      r(String.raw`\b(?:wouldn't\s+take\s+no|kept\s+(?:saying|pushing|calling)|push\w*|pressur\w+|insist\w*|guilt\w*|right\s+then|right\s+now|hadn't|never\s+pledged)\b`),
      r(String.raw`\b(?:card\s+number|credit\s+card|cashier's\s+check|wire|gift\s+cards?|overnight|courier|pay\w*\s+(?:by|with))\b`),
    ],
  },
  {
    // "Mortgage help": sign over your title.
    id: 'deed_scam',
    group: 'impersonation',
    title: 'Offers mortgage help in return for your title or a fee',
    explanation: 'Companies that ask you to sign over your home, or sell you public records, are a known scam.',
    weight: 0.55,
    roles: [
      r(String.raw`\b(?:foreclos\w+|mortgage|lien|property\s+records?|deed)\b`),
      r(String.raw`\b(?:sign\w*\s+over|transfer\w*\s+(?:the\s+)?(?:title|deed)|\bfor\s+\$?\d+(?:\s+dollars)?|\$\s?\d+)\b|\btitle\b`),
      r(String.raw`\b(?:trust|offer\w*|mailed|letter|official|limited|call)\b`),
    ],
  },
];
