import type { Hit, InputKind, RiskLevel } from './types';

/** Plain-language text for results. Sixth-grade reading level, no blame. */

export const NO_WARNING_STEP =
  'Check with the person or company yourself before you act. Finding no warning signs does not mean it is real.';

export const DEFAULT_VERIFY = [
  'Call the number on the back of your card, or on a bill or statement you already have.',
  'Type the website address yourself instead of using a link.',
  'Ask someone you trust before you act.',
];

const FAMILY_VERIFY = [
  'Call your family member on the number you already have for them.',
  'Ask a question only they would know the answer to.',
  'Ask someone you trust before you send anything.',
];

const BOSS_VERIFY = [
  'Call the person on a number you already have, or ask them face to face.',
  'Do not buy cards or send money until you have spoken to them.',
  'Ask someone you trust before you act.',
];

const HANDOVER_IDS = ['cash_handover', 'bring_money_to_person', 'courier_cash', 'gold_payment'];
const DANGER_IDS = ['harm_threat', 'harm_at_door', 'extortion', 'extortion_concept', 'arrest_threat', 'authority_crime'];
// Someone is on the way, at the door, or making threats.
const NEAR_DANGER = /\b(?:on (?:his|her|their|the) way|(?:at|to) (?:the|her|his|their|my|your) door|came to (?:the|her|his|their|my) door|knock\w*|outside|threat\w*)\b/;
const AT_DOOR = /\b(?:(?:at|to) (?:the|her|his|their|my|your) door|came to (?:the|her|his|their|my) door|knock\w*|outside)\b/;

/** Danger comes first: it shapes every next step. */
export function isDanger(level: RiskLevel, hits: Hit[], text: string): boolean {
  if (hits.some((h) => DANGER_IDS.includes(h.id) || h.id.startsWith('danger_'))) return true;
  return level !== 'none_found' && NEAR_DANGER.test(text);
}

export function nextStepFor(level: RiskLevel, strongest: Hit | undefined, hits: Hit[] = [], text = '', kind: InputKind = 'message'): string {
  if (hits.some((h) => h.id === 'self_harm_other') && !hits.some((h) => h.id === 'self_harm')) return 'Call 911 now if they might hurt themselves, and do not leave them alone.';
  if (hits.some((h) => h.id === 'self_harm')) return 'If you might hurt yourself, call 911 now, and stay with someone you trust.';
  const danger = isDanger(level, hits, text);
  const first = danger ? 'If you feel in danger, call 911. ' : '';
  if (level === 'none_found') return `${first}${NO_WARNING_STEP}`;
  if (hits.some((h) => h.id.startsWith('happened'))) return `${first}Choose "I already clicked, replied or paid" below to see what to do first.`;
  const stop = kind === 'call' ? 'hang up' : 'stop replying';
  const door = AT_DOOR.test(text) ? ' Do not let them in.' : '';
  let body: string;
  if (level === 'careful') {
    body =
      kind === 'call'
        ? 'Do not give money or details yet. Hang up and check with the person or company yourself using a number you already have.'
        : 'Do not reply, click or pay yet, and check with the person or company yourself using a number you already have.';
  } else if (hits.some((h) => HANDOVER_IDS.includes(h.id))) {
    body = `Do not hand over any cash, gold or cards, and ${stop}.`;
  } else {
    switch (strongest?.group) {
      case 'payment':
        body = `Do not pay, and ${stop}.`;
        break;
      case 'credentials':
        body = `Do not share any code, password or number, and ${stop}.`;
        break;
      case 'remote_access':
        body = `Do not install anything or give control of your computer, and ${stop}.`;
        break;
      case 'link':
        body = `Do not open the link, and ${stop}.`;
        break;
      case 'secrecy':
      case 'impersonation':
      case 'prize_refund':
      case 'investment_romance':
      case 'move_app':
        body = kind === 'call' ? 'Do not send money or details. Hang up, and talk to someone you trust.' : 'Do not send money or details. Stop replying, and talk to someone you trust.';
        break;
      default:
        body = `Do not reply, pay or click, and talk to someone you trust first.`;
    }
  }
  return `${first}${body}${door}`;
}

export function verifyFor(hits: Hit[]): string[] {
  if (hits.some((h) => h.id === 'self_harm_other') && !hits.some((h) => h.id === 'self_harm')) return ['Stay with them, and call someone you trust.'];
  if (hits.some((h) => h.id === 'self_harm')) return ['Stay with someone you trust.'];
  if (hits.some((h) => h.id === 'boss_favor')) return BOSS_VERIFY;
  return hits.some((h) => h.id.startsWith('family_')) ? FAMILY_VERIFY : DEFAULT_VERIFY;
}

export const CANNOT_JUDGE_MESSAGE = {
  empty: 'Paste or type the message you want to check.',
  too_short: 'This is too short for us to check. That does not mean it is fine. If there is more of the message, paste all of it.',
  not_english:
    'We can only read English right now, so we could not check this. That does not mean it is fine. Ask someone you trust.',
} as const;
