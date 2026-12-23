import type { Signal } from '../types';
import { CL, g } from './shared';

const PERSON = String.raw`(?:you|your|him|her|them|me|my|us|our|his|their|everyone|anyone)`;
const HARM = String.raw`(?:hurt|kill|harm|shoot|stab|beat|burn|attack|injure|punish|come after)`;

/**
 * Threat of harm. A threat to hurt a person is the most serious sign there is: it is high with
 * or without a request for money. Everyday uses ("my knee is killing me", "it won't hurt you",
 * "the nurse is at the door") have no threatening speaker, a person as the target and a
 * future threat at the same time, so they do not match.
 */
export const threatSignals: Signal[] = [
  {
    id: 'harm_threat',
    group: 'impersonation',
    title: 'Threatens to hurt you or someone you love',
    explanation: 'A threat of harm is serious. Real banks, agencies and companies do not make threats like this.',
    weight: 0.95,
    hard: true,
    patterns: g(
      // "...or I will hurt your daughter", "said he would hurt me"
      String.raw`\b(?:i|we|he|she|they|someone|somebody)(?:'ll|'d)?\s+(?:(?:will|would|can|could|might|may|am going to|are going to|is going to|going to|gonna)\s+)?(?:\w+\s+){0,2}?${HARM}\w*\s+(?:\w+\s+){0,2}?${PERSON}\b`,
      String.raw`\bthreaten\w*\s+(?:to\s+)?${HARM}\b`,
      // "I know where you live"
      String.raw`\bi\s+know\s+where\s+(?:you|your\s+\w+|she|he|they)\s+(?:live|work|go|lives|works)\b|\bknow\s+where\s+${PERSON}\s+(?:family|kids?|children|\w+)\s+(?:live|lives|go|goes|school)\b`,
      String.raw`\b(?:i|we)(?:'m|'re| am| are)\s+watching\s+(?:you|your)\b`,
      String.raw`\b(?:or|if|unless|otherwise)\b${CL}{0,40}?\b(?:come|show up)\s+(?:to|at)\s+your\s+(?:house|home|door|work)\b`,
      String.raw`\b(?:gun|knife|weapon)s?\b${CL}{0,20}?\b${PERSON}\b`,
    ),
  },
  {
    id: 'harm_at_door',
    group: 'impersonation',
    title: 'Someone is outside and will not leave or is making demands',
    explanation: 'A person who stays at your door and makes demands is a danger. Do not let them in.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\bstill\s+(?:outside|at\s+(?:the|my|her|his|our)\s+door)\b${CL}{0,80}?\b(?:demand\w*|cash|money|threat\w*|scared|afraid|terrified|won't\s+leave)\b`,
      String.raw`\b(?:demand\w*|cash|money|threat\w*|scared|afraid|terrified)\b${CL}{0,80}?\bstill\s+(?:outside|at\s+(?:the|my|her|his|our)\s+door)\b`,
      String.raw`\b(?:won't|will\s+not|refus\w+\s+to)\s+leave\b${CL}{0,60}?\b(?:door|house|home|porch)\b`,
    ),
  },
];
