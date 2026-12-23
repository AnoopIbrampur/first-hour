import type { Concept } from '../concepts';
import { r } from './shared';

/** Remote access concepts: someone who contacted you is watching or controlling your device. */
export const remoteAccessConcepts: Concept[] = [
  {
    id: 'remote_session',
    group: 'remote_access',
    title: 'Someone who contacted you can see or control your device',
    explanation: 'Someone who contacts you first and takes over your computer is a warning sign. End the session and call your bank on a number you already have.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:let\s+me\s+(?:connect|log|access|take|remote|get\s+into)|(?:i|we)(?:'ll|\s+will)\s+(?:connect|take\s+(?:control|over)|access|remote|log\s+(?:in|on)\s+to)|caller|called|phoned|rang|technician|tech|support|someone|man|woman|lady|person|engineer|agent|company|provider|microsoft|apple|internet|pop-?up|message|email|on\s+the\s+(?:phone|line))\b`),
      r(String.raw`\b(?:connect\w*\s+(?:\w+\s+){0,2}?(?:to\s+)?(?:your|my|the)\s+(?:computer|laptop|pc|device|phone|screen)|(?:computer|laptop|pc|device)\s+remotely|remote(?:ly)?\s+(?:access|control|desktop|session|support|connection)|(?:operat\w+|control\w*|tak\w+\s+over|access\w*|open\w*)\s+(?:\w+\s+){0,2}(?:laptop|computer|pc|desktop|device|tablet|screen|mouse|cursor)|(?:mouse|cursor)\b[^.!?\n]{0,30}\b(?:itself|own|moving|move\w*)|screen[- ]shar\w+|(?:see|view|watch\w*|look\w*)\s+(?:\w+\s+){0,6}(?:screen|desktop|computer)|still\s+(?:connected|on\s+the\s+(?:phone|line))|let\s+(?:him|her|them)\s+(?:in\s+)?(?:to\s+)?(?:my|your|the)\s+(?:computer|laptop|pc|device))\b`),
    ],
    checkNegation: [1],
    // A relative offering to help in person is not a stranger asking for access.
    exclude: /\b(?:i'll|i will|i'm going to|let me)\b[^.!?\n]{0,30}\b(?:set up|setup|help|show)\b|\b(?:i'm|i am) helping you\b|\bhelping you with\b/,
  },
  {
    // Typing something into a box, or installing a tool, "so they can see your screen".
    id: 'let_them_see_screen',
    group: 'remote_access',
    title: 'Asks you to install or type something so they can see your screen',
    explanation: 'This is how scammers get a view of, or control over, your device.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:install\w*|download\w*|typ(?:e|ed|es|ing)|ent(?:er|ered|ering)|open\w*|run)\b`),
      r(String.raw`\bso\s+(?:they|he|she|i|we)\s+(?:could|can|may|might|would|will)\s+(?:see|view|look|access|control|connect|get|fix|watch)\b`),
      r(String.raw`\b(?:screen|computer|laptop|desktop|device|pc|tablet|phone|machine)\b`),
    ],
    checkNegation: [0],
  },
];
