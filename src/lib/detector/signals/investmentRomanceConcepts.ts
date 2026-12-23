import type { Concept } from '../concepts';
import { r } from './shared';

/** Investment and romance concepts: a new friend, an obstacle, then money. */
export const investmentRomanceConcepts: Concept[] = [
  {
    // A partner you have not met, a problem (customs, hospital, visa, frozen account) and a request for money.
    id: 'romance_money',
    group: 'investment_romance',
    title: 'An online partner has a problem that needs your money',
    explanation: 'Someone you have not met in person who keeps needing money is a classic romance scam.',
    weight: 0.8,
    scope: 'text',
    roles: [
      r(String.raw`\b(?:sweetheart|boyfriend|girlfriend|my\s+love|my\s+darling|darling|beloved|fianc\w+|dating\s+(?:site|app)|met\s+online|never\s+(?:met|video[- ]?called)|our\s+chats|new\s+friend\s+(?:overseas|abroad|online)|online\s+(?:friend|partner)|i\s+love\s+you|miss\s+you|only\s+one\s+i\s+trust)\b`),
      r(String.raw`\b(?:customs|hospital|clinic|visa|seized|frozen|stuck|stranded|emergenc\w+|release|ticket|flight|airport|shipment|paperwork|surgery|medical|bill|detained)\b`),
      r(String.raw`\b(?:need\w*|send\w*|pay\w*|cover\w*|wir(?:e|ed|ing)|transfer\w*|fee|repay\w*|lend|loan|funds|money|\$\s?\d|\d[\d,]{2,})\b`),
    ],
  },
  {
    // A "wrong number" or stranger who is friendly and talks about investing.
    id: 'stranger_finance',
    group: 'investment_romance',
    title: 'A stranger starts a friendly chat and talks about investing',
    explanation: 'Friendly strangers who bring up trading or "steady profit" are often building up to an investment scam.',
    weight: 0.7,
    scope: 'text',
    roles: [
      r(String.raw`\b(?:wrong\s+(?:number|person)|texted\s+(?:him|her|me|them)?\s*by\s+mistake|by\s+mistake|found\s+your\s+(?:number|contact)|got\s+your\s+number|is\s+this\s+\w+)\b`),
      r(String.raw`\b(?:seem\s+(?:kind|nice|sweet)|you\s+seem|chat\w*|friend|nice\s+to\s+meet)\b`),
      r(String.raw`\b(?:invest\w*|trading|returns?|profit\w*|gold|crypto\w*|forex|stocks?|platform|finance|portfolio|dividends?)\b`),
    ],
  },
  {
    // A trading app that shows growing balances but will not let you take money out.
    id: 'locked_withdrawals',
    group: 'investment_romance',
    title: 'A trading site will not let you take money out',
    explanation: 'Fake trading sites show fake profits and ask for more money before you can withdraw.',
    weight: 0.85,
    roles: [
      r(String.raw`\b(?:invest\w*|trading|returns?|profit\w*|crypto\w*|platform|doubl\w+|balance)\b`),
      r(String.raw`\b(?:withdraw\w*|take\s+(?:any|it|money)\s+out|unlock\w*)\b`),
      r(String.raw`\b(?:tax|fee|more|add|pay\w*|payment|charge|release|deposit\w*)\b`),
    ],
  },
];
