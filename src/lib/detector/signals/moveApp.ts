import type { Signal } from '../types';
import { CL, g } from './shared';

/**
 * Move-app group. Scammers ask to switch to WhatsApp, Telegram or similar because those
 * chats are harder for a bank or the police to trace and are not covered by the first app's
 * safety filters.
 */
export const moveAppSignals: Signal[] = [
  {
    id: 'move_to_app',
    group: 'move_app',
    title: 'Asks you to move to another chat app',
    explanation: 'Scammers move chats to apps like WhatsApp or Telegram to stay out of sight.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:text|message|contact|reach|add|find|chat with)\s+(?:me|us)\b${CL}{0,25}?\b(?:on|via|at|through)\s+(?:whatsapp|telegram|signal|viber|wechat|kik|line|google chat|hangouts)\b`,
      String.raw`\b(?:move|switch|continue|take|go)\b${CL}{0,30}?\b(?:to|on|over to)\s+(?:whatsapp|telegram|signal|viber|wechat|kik|google chat|hangouts)\b`,
      String.raw`\b(?:whatsapp|telegram|wechat|viber)\b${CL}{0,15}?\b(?:at|number|:)\s*\+?\d`,
      String.raw`\bjoin\b${CL}{0,30}?\b(?:telegram|whatsapp|discord)\b${CL}{0,10}?\b(?:group|chat|channel)\b`,
      String.raw`\bt\.me/\S+`,
    ),
  },
];
