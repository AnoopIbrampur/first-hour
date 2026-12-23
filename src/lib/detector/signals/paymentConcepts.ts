import type { Concept } from '../concepts';
import { MONEY_WORDS, r } from './shared';

/**
 * Payment concepts: who is asked to move what, to whom. These replace long phrases with
 * roles, so "told her to pull out eight thousand and give it to a courier" and "Withdraw your
 * balance and give it to our runner" are the same pattern.
 */
export const paymentConcepts: Concept[] = [
  {
    // Take money out of the bank, then hand it to a person or leave it for pickup.
    id: 'cash_handover',
    group: 'payment',
    title: 'Asks you to take out cash and hand it to someone',
    explanation: 'No bank or agency sends someone to collect your cash, even to keep it safe.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:withdr(?:aw|ew|awn|awing|awals?)\w*|tak(?:e|es|ing|en)\s+(?:\w+\s+){0,2}out|took\s+(?:\w+\s+){0,2}out|pull(?:s|ed|ing)?\s+(?:\w+\s+){0,2}out|(?:go|went|drove|drive|driving|going|head(?:ed)?|walk\w*)\s+(?:\w+\s+){0,3}(?:atm|bank))\b`),
      r(String.raw`(?<![a-z0-9])${MONEY_WORDS}`),
      r(String.raw`\b(?:giv(?:e|es|ing)|gave|hand(?:s|ed|ing)?\s+(?:\w+\s+){0,3}(?:over|to)|bring\w*|brought|leav(?:e|es|ing)|left|drop\w*|deliver\w*|pass(?:ed|ing)?\s+(?:it\s+)?(?:to|on)|swing\w*\s+by|pick\w*\s+(?:it\s+|them\s+)?up|collect\w*|come\s+by|comes\s+by|put\w*\s+(?:\w+\s+){0,5}(?:bag|box|envelope|door|porch)|safekeeping|safe\s+place|hold\s+it)\b`),
      r(String.raw`\b(?:courier|runner|driver|messenger|officer|agent|lawyer|attorney|investigator|deputy|stranger|someone|somebody|man|guy|woman|lady|person|representative|employee|inspector|bondsman|caller|safekeeping|safe\s+place|protect\w*|audit|evidence)\b`),
    ],

  },
  {
    // "Bring $8,000 to a lawyer in the parking lot."
    id: 'bring_money_to_person',
    group: 'payment',
    title: 'Asks you to hand money to a person',
    explanation: 'Handing cash to a lawyer, agent or stranger who says they can help is a known scam.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:bring\w*|brought|carry\w*|deliver\w*|hand(?:s|ed|ing)?\s+(?:\w+\s+){0,2}(?:over|to)|giv(?:e|es|ing)|gave|mail\w*|leav(?:e|es|ing)|left|drop\w*)\b`),
      r(String.raw`(?:\$\s?\d[\d,.]*|\bcash\b|\b\w+\s+thousand\b|\bbills\b)`),
      r(String.raw`\b(?:lawyer|attorney|bondsman|judge|courier|runner|officer|agent|stranger|messenger|public\s+defender|representative)\b`),
      r(String.raw`\b(?:told|ask(?:ed|s|ing)?|had\s+to|has\s+to|must|need(?:s|ed)?|wanted|wants?|insist\w*)\b`),
    ],
    checkNegation: [0],
  },
  {
    // Cash or bitcoin fed into a machine or kiosk, then scanned to a wallet or code.
    id: 'crypto_machine',
    group: 'payment',
    title: 'Asks you to put cash into a crypto machine',
    explanation: 'Money fed into these machines goes to the person who asked, and is very hard to get back.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:machines?|kiosks?|terminals?)\b`),
      r(String.raw`\b(?:feed\w*|put\w*|insert\w*|deposit\w*|load\w*|slid\w+|scan\w*)\b`),
      r(String.raw`\b(?:bitcoin|crypto\w*|digital\s+(?:currency|coins?|money)|btc|wallet|qr\s+code)\b`),
    ],
    checkNegation: [1],
  },
  {
    // Prepaid cards bought and then "scratched" and read out or photographed.
    id: 'prepaid_scratch',
    group: 'payment',
    title: 'Asks you to buy cards and share the numbers',
    explanation: 'Asking for the numbers on the back of store cards is a warning sign. Gift cards are not a way to pay a bill or a fine.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\bcards?\b`),
      r(String.raw`\b(?:buy\w*|bought|purchas\w+|grab\w*|pick\w*\s+up|load\w*|fill\w*|get|got)\b`),
      r(String.raw`\b(?:scratch\w*|silver|strip|(?:read|send|text|photo\w*|picture\w*|snap\w*|tell|giv\w+)\b[^.!?\n]{0,30}\b(?:numbers?|digits|codes?|backs?|pins?))\b`),
    ],
    checkNegation: [1],
  },
  {
    // Money "sent by mistake", with a request to send the rest back.
    id: 'overpayment_return',
    group: 'payment',
    title: 'Asks you to send back money "sent by mistake"',
    explanation: 'In this kind of scam the first payment can fail later, and the money you send back is lost.',
    weight: 0.85,
    hard: true,
    // A refund that has already arrived is not a request to send money back.
    exclude: /\b(?:arrived|came\s+in|was\s+received|in\s+the\s+mail|sure\s+enough)\b/,
    roles: [
      r(String.raw`\b(?:overpa\w+|over-pa\w+|by\s+(?:mistake|accident)|accident(?:ally)?|mistake(?:nly)?|too\s+(?:much|large|big|many)|oops)\b`),
      r(String.raw`\b(?:send\w*|wir\w+|return\w*|pay\w*|repay\w*|refund\w*|forward\w*|transfer\w*|buy)\b[^.!?\n]{0,25}\b(?:back|extra|difference|rest|balance|overpayment|remaining|repay)\b|\bback\b[^.!?\n]{0,15}\b(?:extra|difference|rest|balance)\b`),
      r(String.raw`(?:\$|\d|\bchecks?\b|\bcheques?\b|\bmoney\b|\bfunds\b|\bpayment\b|\brefund\b|\bdollars\b|\bdeposit\b|\bthousand\b|\bsavings\b|\bpayroll\b|\bsalary\b)`),
    ],
  },
  {
    // A threat to spread private material unless money is paid.
    id: 'extortion_concept',
    group: 'payment',
    title: 'Threatens to share private material unless you pay',
    explanation: 'Do not pay. Keep the messages and get help.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:photos?|pictures?|videos?|images?|footage|recordings?|secrets?)\b`),
      r(String.raw`\b(?:threaten\w*|blackmail\w*|extort\w*|(?:would|will)\s+(?:post|share|send|release|email|publish)|(?:post|share|send|release|email|publish)\w*\s+(?:them|it|the\s+\w+)\s+unless)\b`),
      r(String.raw`\b(?:unless|if\s+(?:she|he|they|you)\s+(?:didn't|did\s+not|doesn't|don't|do\s+not)\s+pay|or\s+else|pay\w*\s+(?:him|her|them|me)|sent\s+money|send\s+money|money)\b`),
    ],
    checkNegation: [1],
  },
  {
    // A person asks, in any tense, for a payment of some kind ("asked her to pay a bill for them").
    id: 'asks_pay_reported',
    group: 'payment',
    title: 'Asks for money',
    explanation: 'A request for money matters most when it comes with other warning signs.',
    weight: 0.3,
    roles: [
      r(String.raw`\b(?:ask\w*|want\w*|need\w*|request\w*|told|beg\w*|plead\w*|demand\w*|insist\w*|push\w*|pressur\w+)\b`),
      r(String.raw`\b(?:pay\w*|buy|send\w*|wire\w*|transfer\w*|cover\w*|lend|loan|giv(?:e|es|ing)|mail\w*|settle|repay)\b`),
      r(String.raw`\b(?:bill|money|cash|funds|cards?|fees?|deposit|\$\s?\d|difference|rent|payment|gift|extra|rest|check|something|charge|tax|taxes)\b`),
    ],
    scope: 'sentence',
    checkNegation: [1],
  },
];
