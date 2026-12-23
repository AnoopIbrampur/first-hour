import type { Signal } from '../types';
import { CL, g } from './shared';

/**
 * Prize and refund group. Money that arrives out of the blue ("you won", "you are owed a
 * refund") comes with a catch: a fee, a card number, a bank login or a "repayment".
 */
export const prizeRefundSignals: Signal[] = [
  {
    id: 'prize_win',
    group: 'prize_refund',
    title: 'Says you won a prize you did not enter for',
    explanation: 'Real prizes do not ask you to pay to collect them.',
    weight: 0.55,
    patterns: g(
      String.raw`\byou(?:'ve| have)?\s+(?:been selected|won\b(?!')|been chosen)|\bcongratulations\b${CL}{0,40}?\b(?:won|winner|selected|chosen|prize)\b|\b(?:weekly|daily|lucky|grand)\s+winner\b|\byou(?:'re| are)\s+(?:a|the)\s+winner\b|\bclaim your (?:prize|reward|winnings)\b`,
    ),
  },
  {
    id: 'free_offer',
    group: 'prize_refund',
    title: 'Offers something free out of the blue',
    explanation: 'Free trips, vouchers and prizes in a message are often a way to get your details.',
    weight: 0.35,
    patterns: g(
      String.raw`\bfree\b${CL}{0,40}?\b(?:cruise|vacation|trip|gift|voucher|prize|bonus|iphone|laptop|puppy|kitten)\b`,
      String.raw`\b(?:grab|claim|get)\s+your\s+\$\s?\d+${CL}{0,20}?\b(?:voucher|coupon|gift|reward|bonus)\b`,
    ),
  },
  {
    id: 'medicare_offer',
    group: 'prize_refund',
    title: 'Offers a free medical item or a new Medicare card',
    explanation: 'Medicare does not send texts or calls offering free braces, tests or new cards.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:new|free|202\d)\b${CL}{0,30}?\b(?:medicare|benefits)\s+card\b`,
      String.raw`\bfree\b${CL}{0,30}?\b(?:back brace|knee brace|knee supports?|genetic test|dna (?:test|kit)|cheek swab|medical alert|catheters?|diabetic (?:supplies|testing)|walker)\b`,
    ),
  },
  {
    id: 'advance_fee',
    group: 'prize_refund',
    title: 'Asks for a fee or tax before you get something',
    explanation: 'Having to pay first to receive money or a prize is a classic scam.',
    weight: 0.6,
    patterns: g(
      String.raw`\b(?:processing|release|claim|customs|clearance|activation|port)\s+(?:fee|fees|tax|taxes|charge|charges)\b`,
      String.raw`\bpay\w*\b${CL}{0,30}?\b(?:taxes|tax|fee)\b${CL}{0,25}?\b(?:to (?:claim|receive|release|unlock|collect|withdraw)|before you (?:can|receive))\b`,
      String.raw`\b(?:send|pay)\b${CL}{0,20}?\$\s?\d[\d,]*\s+in\s+taxes\b`,
      String.raw`\bunlock\s+(?:your\s+)?withdrawals?\b`,
    ),
  },
  {
    id: 'refund_owed',
    group: 'prize_refund',
    title: 'Says you are owed a refund',
    explanation: 'Refund messages out of the blue are often used to get your bank login.',
    weight: 0.5,
    patterns: g(
      String.raw`\byou(?:'re| are)?\s+(?:are\s+)?(?:owed|eligible for|entitled to)\s+(?:a|an|your)?\s*(?:tax\s+|medicare\s+|insurance\s+)?refund\b`,
      String.raw`\b(?:we owe you|you have)\s+(?:a\s+|an\s+|unclaimed\s+)?(?:pending\s+)?(?:refund|rebate|reimbursement)\b`,
      String.raw`\b(?:tax|medicare|insurance|overpayment|overcharge)\s+refund\b${CL}{0,40}?\$?\d`,
      String.raw`\bunclaimed (?:funds|money|property|refund)\b`,
    ),
  },
  {
    id: 'overpayment_scheme',
    group: 'prize_refund',
    title: 'Asks you to send back an overpayment',
    explanation: 'In this scam the first payment is fake and the money you send back is real.',
    weight: 0.85,
    hard: true,
    patterns: g(
      String.raw`\b(?:refunded|overpaid|over-paid)\b${CL}{0,30}?\b(?:too much|by mistake|accidentally|in error|extra)\b|\b(?:accidentally|mistakenly)\s+(?:refunded|sent|paid|deposited)\b`,
      String.raw`\b(?:send|wire|return|pay)\b${CL}{0,15}?\b(?:the )?(?:extra|difference|overpayment|excess)\b${CL}{0,10}?\bback\b|\bwire\s+(?:me\s+)?back\s+the\s+(?:difference|extra|balance)\b`,
      String.raw`\bdeposit\b${CL}{0,40}?\b(?:and|then)\s+(?:send|wire|return|pay|transfer|forward)\b`,
      String.raw`\bi\s+overpaid\b`,
    ),
  },
  {
    id: 'easy_money_job',
    group: 'prize_refund',
    title: 'Offers easy money for little work',
    explanation: 'Job offers that pay a lot for simple tasks, or send you a check to spend, are scams.',
    weight: 0.45,
    patterns: g(
      String.raw`\bwork from home\b|\bearn\s+\$?\s?\d[\d,]*\s*(?:a|per|/)\s*(?:week|day|hour)\b|\breviewing products\b|\b(?:mystery|secret) shopper\b`,
      String.raw`\b(?:mail|send)\s+you\s+a\s+(?:cashier's\s+)?(?:check|cheque)\b${CL}{0,40}?\b(?:buy|purchase|equipment|supplies)\b`,
    ),
  },
];
