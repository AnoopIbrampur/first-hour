import type { Signal } from '../types';
import { CL, g } from './shared';

const PEOPLE = String.raw`(?:anyone|anybody|any one|everyone|family|relatives?|aunt|auntie|uncle|cousin|pastor|mom|mum|dad|mother|father|parents?|grand\w+|children|kids?|son|daughter|husband|wife|spouse|friends?|neighbou?rs?|bank|branch|teller|staff|police|advis[eo]r|lawyer|doctor|manager|nobody)`;

/**
 * Secrecy group. Real banks, agencies and relatives in trouble do not ask you to hide a
 * request for money from the people who would protect you. These phrases include their
 * own "do not", so the negation check is switched off for them.
 */
export const secrecySignals: Signal[] = [
  {
    id: 'keep_secret',
    group: 'secrecy',
    title: 'Asks you to keep it secret',
    explanation: 'A request for secrecy is a warning sign. It keeps family, staff or the bank from warning you.',
    weight: 0.5,
    negatable: false,
    // A surprise party is not a scam.
    exclude: /\b(?:surprise|birthday|party|anniversary|secret santa)\b/,
    patterns: g(
      String.raw`\b(?:do not|don't|dont|never|cannot|can't|can not|must not|mustn't|should not|shouldn't|won't|not)\s+(?:to\s+)?(?:tell|say anything to|let|inform|notify|mention|discuss|talk to|speak to|call|phone|ring|text|message|email|contact|involve|alert|warn)\b${CL}{0,50}?\b${PEOPLE}\b(?!\s+(?:your|the|this|that)?\s*(?:pin|password|passcode|codes?|login|card number|ssn|social security))`,
      String.raw`\b(?:do not|don't|dont|never|must not|cannot|can't)\s+(?:discuss|mention|talk about|speak about|reveal|disclose)\s+(?:this|it|that|these|the)\b`,
      String.raw`\bkeep\s+(?:this|it|that|the matter|everything)\b${CL}{0,25}?\b(?:secret|between (?:us|you and me)|private|quiet|confidential|to yourself)\b`,
      String.raw`\bkeep\s+(?:\w+\s+)?quiet\b`,
      // Teaching you to distrust the people who would protect you.
      String.raw`\b(?:tellers?|branch staff|bank staff|employees|staff|your family|daughter|son)\b${CL}{0,25}?\b(?:in on it|are involved|might be in on|can't be trusted|cannot be trusted)\b|\b(?:shouldn't|should not|can't|cannot|don't|do not|not) trust\b${CL}{0,20}?\b(?:tellers?|staff|branch|family|police|anyone)\b`,
      String.raw`\bjust between (?:us|you and me)\b|\bbetween you and me\b|\bour little secret\b`,
    ),
  },
];
