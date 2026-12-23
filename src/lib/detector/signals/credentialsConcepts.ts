import type { Concept } from '../concepts';
import { r } from './shared';

/**
 * Credentials concepts: a code arrived and someone else asked for it, or a person typed
 * their details into a page they reached through a message.
 */
export const credentialsConcepts: Concept[] = [
  {
    // "He got a text with six numbers, and the man on the phone asked what they were."
    id: 'code_forwarded',
    group: 'credentials',
    title: 'Someone asked for a code that was sent to the phone',
    explanation: 'If someone contacted you and wants this code, do not share it. If you asked for it yourself just now, type it only on the site or app you opened.',
    weight: 0.9,
    hard: true,
    roles: [
      r(String.raw`\b(?:(?:four|five|six|4|5|6|\d)[- ]?(?:digit|digits|numbers?)|(?:numbers?|digits|code|passcode|one-time\s+\w+|verification\s+(?:one|code|number)|pin)\b[^.!?\n]{0,30}\b(?:arriv\w+|receiv\w+|came|texted|sent|just\s+got)|(?:verification|one-time|security|confirmation)\s+(?:code|one|number|passcode)|passcode)\b`),
      r(String.raw`\b(?:ask\w*|want\w*|need\w*|insist\w*|demand\w*|kept\s+asking|read\s+(?:them|it)\s+(?:out|back|to)|reply\s+with\s+(?:it|them)|send\s+(?:it|them)\s+(?:back|to)|forward\s+(?:it|them)|tell\w*\s+(?:him|her|them|me)\s+(?:what|the)|repeat\w*|spell\w*)\b`),
      r(String.raw`\b(?:caller|rang|phoned|called|calling|on\s+the\s+phone|man|woman|lady|person|someone|stranger|agent|support|team|we|us|our)\b`),
    ],
    checkNegation: [1],
    // A person who typed the code themselves: "Nothing was asked of anyone on the phone."
    exclude: /\bcode\s*word\b|\bsafe\s*word\b|\b(?:typed|entered|enters|keyed?|types?|enter|put)\s+it(?:\s+in)?\b|\bmyself\b/,
  },
  {
    // Clicked a link from a message, then typed details into the page.
    id: 'details_typed_after_link',
    group: 'credentials',
    title: 'Details were typed into a page reached from a message',
    explanation: 'Pages reached from a message can copy what you type. Contact your bank right away if this happened.',
    weight: 0.7,
    roles: [
      r(String.raw`\b(?:click\w*|tapp?(?:ed|ing)?|open\w*|follow\w*)\s+(?:\w+\s+){0,2}(?:link|through|message|email|page|text)\b`),
      r(String.raw`\b(?:typ(?:e|ed|ing)|ent(?:er|ered|ering)|put\s+in|gave|giv(?:e|es|ing)|submit\w*|fill\w*|settl\w+|pa(?:y|id))\b`),
      r(String.raw`\b(?:username|password|secret\s+word|card|login|pin|details|number|credentials|ssn)\b`),
    ],
  },
];
