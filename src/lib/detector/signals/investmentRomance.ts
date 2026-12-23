import type { Signal } from '../types';
import { CL, g } from './shared';

/**
 * Investment and romance group. These scams build trust over days or weeks and then ask
 * for money, so the first message may look friendly. We look for the promises, the
 * "private deal" language, and the standard stories (stuck overseas, account frozen).
 */
export const investmentRomanceSignals: Signal[] = [
  {
    id: 'guaranteed_returns',
    group: 'investment_romance',
    title: 'Promises big or guaranteed returns',
    explanation: 'No real investment can promise high returns with no risk.',
    weight: 0.55,
    patterns: g(
      String.raw`\bguaranteed\s+(?:returns?|profits?|income)\b|\b(?:zero|no)\s+risk\b|\brisk[- ]free\b`,
      String.raw`\b\d{1,3}\s*(?:%|percent)\s+(?:a|per|every)\s+(?:day|week|month)\b|\bdoubl\w+\s+(?:your|the)\s+(?:deposit|money|investment|savings)\b`,
    ),
  },
  {
    id: 'trading_group',
    group: 'investment_romance',
    title: 'Invites you to a trading group or platform',
    explanation: 'Private trading groups and platforms found through messages are a common scam.',
    weight: 0.3,
    patterns: g(String.raw`\b(?:trading (?:platform|group|signals?|bot)|forex|crypto (?:trading|investment|opportunity)|investment group)\b`),
  },
  {
    id: 'private_deal',
    group: 'investment_romance',
    title: 'Offers a private deal just for you',
    explanation: 'Real investments do not need to be secret or rushed.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:private|exclusive|special|limited|insider|once[- ]in[- ]a[- ]lifetime)\s+(?:deal|opportunity|investment|tip)\b`,
      String.raw`\bonly\s+for\s+(?:people|those|select|a few|clients)\b${CL}{0,30}?\b(?:savings|invest\w*|capital|funds)\b|\bsecurities rules\b`,
    ),
  },
  {
    id: 'romance_story',
    group: 'investment_romance',
    title: 'Tells a story that keeps you from meeting',
    explanation: 'Being far away, never on video, or with a frozen account are common romance scam stories.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:stuck|stranded|working|deployed|stationed)\s+(?:\w+\s+){0,3}?(?:overseas|abroad|oil rig|offshore)\b`,
      String.raw`\b(?:oil rig|offshore (?:rig|platform)|military (?:doctor|engineer)|widowed (?:\w+\s+)?(?:doctor|engineer|general|surgeon)|widow(?:er)?)\b`,
      String.raw`\bnever met\b|\bmy\s+account\s+is\s+frozen\b|\b(?:can't|cannot|unable to)\s+(?:access|get to)\s+(?:my|the)\s+(?:account|funds|money|bank)\b`,
      String.raw`\b(?:chatting|talking|messaging)\s+online\s+for\s+\d+\s+(?:months?|weeks?|years?)\b`,
    ),
  },
  {
    id: 'stranger_opener',
    group: 'investment_romance',
    title: 'Starts with a "wrong number" or a stranger saying hello',
    explanation: 'A friendly message from a stranger is often the start of a long scam.',
    weight: 0.3,
    patterns: g(
      String.raw`\bwrong number\b|\bfound your (?:number|contact)\b|\bgot your (?:number|contact)\b|\bhow are you doing today\b`,
    ),
  },
];
