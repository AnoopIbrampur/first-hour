import type { Concept } from '../concepts';
import { r } from './shared';

/** Move-app concepts: take the conversation or the payment somewhere that cannot be traced. */
export const moveAppConcepts: Concept[] = [
  {
    id: 'other_chat_app',
    group: 'move_app',
    title: 'Asks you to move to another chat app',
    explanation: 'Scammers move chats off the site you met on, where nobody can see or help.',
    weight: 0.5,
    roles: [
      r(String.raw`\b(?:messag\w+|text\w*|contact\w*|chat\w*|talk\w*|reach\w*|dm)\b`),
      r(String.raw`\b(?:me|us)\b[^.!?\n]{0,15}\b(?:on|via|through|at|in)\s+(?:the\s+|my\s+)?(?:other|different|another|private|separate)\s+(?:chat|messaging|app|platform|site|channel|service)\b`),
    ],
    scope: 'sentence',
  },
  {
    id: 'skip_the_platform',
    group: 'move_app',
    title: 'Tells you not to use the site\'s own messages or payments',
    explanation: 'Real sellers and buyers use the site\'s protections. Scammers steer you away from them.',
    weight: 0.5,
    roles: [
      r(String.raw`\b(?:don't|do\s+not|not\s+to|never|instead\s+of)\s+use\w*\s+(?:the\s+)?(?:\w+'?s?\s+)?(?:messages?|messaging|payments?|chat|site|app|platform|marketplace|checkout)\b`),
    ],
    scope: 'sentence',
  },
];
