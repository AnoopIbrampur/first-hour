import type { Concept } from '../concepts';
import { r } from './shared';

/** Prize, refund, job and pet concepts: a promise on one side, a fee or deposit on the other. */
export const prizeRefundConcepts: Concept[] = [
  {
    id: 'prize_fee_concept',
    group: 'prize_refund',
    title: 'Asks you to pay fees or taxes to get a prize',
    explanation: 'Being asked to pay to collect a prize is a warning sign.',
    weight: 0.85,
    roles: [
      r(String.raw`\b(?:won|win|winner|lottery|sweepstakes|award|prize|inheritance|cruise|selected|chosen|cheque|check)\b`),
      r(String.raw`\b(?:pay\w*|cover\w*|send\w*|wir(?:e|ed|ing))\b[^.!?\n]{0,30}\b(?:taxes|tax|fees?|customs|duties|charges?)\b`),
    ],
    checkNegation: [1],
  },
  {
    // A check "to buy equipment" for a job, or funds to receive and forward.
    id: 'job_check_equipment',
    group: 'prize_refund',
    title: 'A job that sends you a check to buy equipment',
    explanation: 'A check like this can turn out to be fake, and the money you spend or send out is then lost.',
    weight: 0.6,
    roles: [
      r(String.raw`\b(?:checks?|cheques?)\b`),
      r(String.raw`\b(?:buy|purchas\w+)\b`),
      r(String.raw`\b(?:equipment|supplies|vendor|software|computer)\b`),
    ],
  },
  {
    id: 'job_forward_funds',
    group: 'prize_refund',
    title: 'A job that has you receive money and pass it on',
    explanation: 'Passing on money for someone else can make you part of a crime. Do not accept it.',
    weight: 0.8,
    roles: [
      r(String.raw`\b(?:receiv\w+|accept\w*)\s+(?:funds|payments?|money|packages?)\b`),
      r(String.raw`\b(?:forward|send|wire|ship|transfer)\w*\b`),
      r(String.raw`\b(?:commission|keep\s+\d+\s*(?:%|percent))\b`),
    ],
  },
  {
    id: 'unlock_for_pay',
    group: 'prize_refund',
    title: 'Asks you to pay money to unlock more',
    explanation: 'Needing to pay to unlock the next step is how task and trading scams keep taking money.',
    weight: 0.7,
    roles: [
      r(String.raw`\bunlock\w*\b`),
      r(String.raw`\b(?:deposit\w*|pay\w*|money|fee|funds|add|tax)\b`),
    ],
    checkNegation: [0],
  },
  {
    // Pets and flats found online: a fee or deposit sent by an untraceable method.
    id: 'deposit_scam',
    group: 'prize_refund',
    title: 'Asks for a deposit or fee for a pet or home you have not seen',
    explanation: 'Fees for pets and rentals that you pay by transfer or app are often lost for good.',
    weight: 0.65,
    roles: [
      r(String.raw`\b(?:puppy|puppies|kitten|dog|cat|pet|adoption|apartment|flat|rental|keys|vehicle)\b`),
      r(String.raw`\b(?:send|pay\w*|paid|wir(?:e|ed))\b[^.!?\n]{0,30}\b(?:fee|deposit|shipping|crate|insurance)\b|\b(?:fee|deposit)\b[^.!?\n]{0,20}\b(?:by|through|via)\b`),
      r(String.raw`\b(?:payment\s+app|transfer|wire|zelle|gift|prepaid|cash\s*app|western\s+union|money\s+order|app|kept\s+asking\s+for\s+more|never\s+(?:came|arrived|shipped)|owner\s+is\s+abroad|abroad)\b`),
    ],
    checkNegation: [1],
  },
];
