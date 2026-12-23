import type { Hit, RiskLevel } from './types';

/** Plain-language text for results. Sixth-grade reading level, no blame. */

export const NO_WARNING_STEP =
  'We found no warning signs, but that does not mean it is real, so check with the company yourself before you act.';

const CAREFUL_STEP =
  'Do not reply, click or pay yet, and check with the company yourself using a number you already have.';

export const DEFAULT_VERIFY = [
  'Call the number on the back of your card, or on a bill or statement you already have.',
  "Type the company's website address yourself instead of using a link.",
  'Ask someone you trust before you act.',
];

const FAMILY_VERIFY = [
  'Call your family member on the number you already have for them.',
  'Ask a question only they would know the answer to.',
  'Ask someone you trust before you send anything.',
];

const HANDOVER_IDS = ['cash_handover', 'bring_money_to_person', 'courier_cash', 'gold_payment'];
const DANGER_IDS = ['extortion', 'extortion_concept', 'arrest_threat', 'authority_crime'];
// Someone is on the way, at the door, or making threats.
const NEAR_DANGER = /\b(?:on (?:his|her|their|the) way|at (?:the|her|his|their|my|your) door|came to (?:the|her|his|their) door|knock\w*|outside|threat\w*)\b/;

export function nextStepFor(level: RiskLevel, strongest: Hit | undefined, hits: Hit[] = [], text = ''): string {
  if (level === 'none_found') return NO_WARNING_STEP;
  if (level === 'careful') return CAREFUL_STEP;
  const handover = hits.some((h) => HANDOVER_IDS.includes(h.id));
  const danger = hits.some((h) => DANGER_IDS.includes(h.id)) || (handover && NEAR_DANGER.test(text));
  if (handover) {
    return `${danger ? 'If you feel in danger, call 911. ' : ''}Do not hand over any cash, gold or cards, and stop replying.`;
  }
  switch (strongest?.group) {
    case 'payment':
      return danger
        ? 'If you feel in danger, call 911. Do not pay, and stop replying.'
        : 'Do not pay, and stop replying.';
    case 'credentials':
      return 'Do not share any code, password or number, and stop replying.';
    case 'remote_access':
      return 'Do not install anything or give control of your computer, and stop replying.';
    case 'link':
      return 'Do not open the link, and stop replying.';
    case 'secrecy':
    case 'impersonation':
    case 'prize_refund':
    case 'investment_romance':
    case 'move_app':
      return 'Do not send money or details, and stop replying until you have checked with someone you trust.';
    default:
      return 'Do not reply, pay or click, and talk to someone you trust first.';
  }
}

export function verifyFor(hits: Hit[]): string[] {
  return hits.some((h) => h.id.startsWith('family_') || h.id === 'boss_favor') ? FAMILY_VERIFY : DEFAULT_VERIFY;
}

export const CANNOT_JUDGE_MESSAGE = {
  empty: 'Paste or type the message you want to check.',
  too_short: 'This is too short for us to check. If there is more of the message, paste all of it.',
  not_english:
    'We can only read English right now, so we could not check this. That does not mean it is fine. Ask someone you trust.',
} as const;
