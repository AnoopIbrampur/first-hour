import type { Signal } from '../types';
import { CL, g } from './shared';

/**
 * Urgency group. Pressure words are common in honest messages too ("final notice" from a
 * library), so each one is weak and the group is capped. They matter when they appear with
 * an account problem, a link or a request for money.
 */
export const urgencySignals: Signal[] = [
  {
    id: 'pressure_words',
    group: 'urgency',
    title: 'Pushes you to act fast',
    explanation: 'Scammers rush you so you do not stop to check.',
    weight: 0.2,
    patterns: g(
      String.raw`\b(?:final|last|urgent|immediate)\s+(?:notice|warning|reminder|attempt|action)\b|\burgent\b|\bimmediately\b|\bright away\b|\bright now\b|\bat once\b|\bact now\b|\bhurry\b|\bdo not delay\b`,
      String.raw`\bwithin\s+(?:the\s+next\s+)?\d+\s*(?:hours?|hrs?|minutes?|mins?)\b|\bin\s+\d+\s*(?:hours?|minutes?)\b`,
      String.raw`\bby (?:tonight|end of (?:the )?day)\b|\boffer ends\b|\btoday only\b|\bexpires? (?:today|tonight)\b|\bonly \d+ (?:spots|left)\b`,
    ),
  },
  {
    id: 'threat_if_no_action',
    group: 'urgency',
    title: 'Threatens a bad result if you do not act',
    explanation: 'A threat of closing, fees or arrest is a way to scare you into acting.',
    weight: 0.35,
    patterns: g(
      String.raw`\b(?:or|otherwise|else|to avoid|before)\b${CL}{0,40}?\b(?:(?:will|would) be )?(?:arrest\w*|closed|closure|suspend\w*|cancel\w*|delet\w*|disconnect\w*|shut ?off|shut down|terminated|returned|blocked|frozen|locked|lose|lost|fined|late fee|penalt\w+|stop(?:ped)?|deport\w*|legal action|prosecut\w*)\b`,
      String.raw`\b(?:will|would)\s+be\s+(?:shut ?off|disconnected|cut off|suspended|closed|cancel(?:l)?ed|terminated|deleted|blocked|locked|frozen)\b`,
      String.raw`\bunless\s+(?:you|she|he|they|the resident)\s+(?:pay\w*|call\w*|confirm\w*|verif\w+|respond\w*|act\w*|send\w*|wir(?:e|ed))\b`,
    ),
  },
  {
    id: 'verify_now',
    group: 'urgency',
    title: 'Tells you to verify right now',
    explanation: 'Real companies do not ask you to verify yourself through a message in a hurry.',
    weight: 0.3,
    patterns: g(String.raw`\bverify\b${CL}{0,15}?\b(?:now|immediately|today|your (?:identity|account|information|details|card))\b`),
  },
];
