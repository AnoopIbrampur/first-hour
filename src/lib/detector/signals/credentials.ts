import type { Signal } from '../types';
import { CL, g } from './shared';

const CODE_NOUN = String.raw`(?:code|codes|passcode|passcodes|pin|otp|one[- ]time (?:code|pass\w*|pin|password)|verification (?:code|number)|security code|confirmation (?:code|number)|auth\w* code)`;

/**
 * Credentials group. A code that is DELIVERED ("Your code is 123456") is normal. A REQUEST
 * to read, send or enter a code, password or PIN is what scammers need to take over an
 * account. Negated requests ("we will never ask for your code") are dropped by the matcher.
 */
export const credentialsSignals: Signal[] = [
  {
    id: 'code_request',
    group: 'credentials',
    title: 'Asks for a code',
    explanation: 'If someone contacted you and wants this code, do not share it. If you asked for it yourself just now, type it only on the site or app you opened.',
    weight: 0.9,
    hard: true,
    // A family member sending a code to the person, who types it in themselves, is not a request.
    exclude: /\bcode\s*word\b|\bsafe\s*word\b|\bfamily\s+(?:code|password)\b|\b(?:my|our)\s+(?:daughter|son|grandson|granddaughter|wife|husband|sister|brother|niece|nephew)\b[^.!?\n]{0,80}\b(?:is sending|will send|sent|sending)\b|\bmyself\b/,
    patterns: g(
      String.raw`\b(?:read|tell|give|send|share|provide|forward|repeat|say|spell|relay)(?:ing)?\s+(?:me|us|him|her|them|that|this|those|these|the|your|any|it|over)\b${CL}{0,35}?\b${CODE_NOUN}\b`,
      // "We just sent you a code. Read it to me now."
      String.raw`\b${CODE_NOUN}\b[^\n]{0,80}?\b(?:read|tell|send|forward|repeat|give)\s+(?:it|them|that|those)\s+(?:back\s+)?(?:out\s+)?to\s+(?:me|us|him|her)\b`,
      // "Never give your code to strangers. Our agent will call and you can give it to him."
      String.raw`(?<=\b${CODE_NOUN}\b[^\n]{0,150})(?<=\b(?:agent|representative|rep|technician|officer|colleague|caller|team|specialist|advisor|adviser|manager|support)\b[^\n]{0,80})\byou\s+(?:can|may|should|will|must)\s+(?:then\s+)?(?:read|tell|give|send|share|forward|repeat)\s+(?:it|them|that|those|the\s+code)\s+(?:back\s+)?(?:out\s+)?to\s+(?:him|her|them)\b`,
      String.raw`\btext\s+(?:me|us|him|her|them|it)\b${CL}{0,35}?\b${CODE_NOUN}\b`,
      String.raw`\b(?:reply|respond)\s+with\b${CL}{0,35}?\b${CODE_NOUN}\b`,
      String.raw`\b(?:need|needs|want|wants|wanted|needed)\b${CL}{0,35}?\b(?:the|your|that|this|those|these|a)\s+(?:\w+[- ]digit\s+)?${CODE_NOUN}\b`,
      String.raw`\bask(?:s|ed|ing)?\b(?:\s+\w+)?\s+for\b${CL}{0,25}?\b${CODE_NOUN}\b`,
      String.raw`\b(?:read|tell|give|send)\s+(?:me|him|her|them)\s+(?:the\s+)?(?:\w+[- ]digit\s+)?${CODE_NOUN}\b`,
    ),
  },
  {
    id: 'password_request',
    group: 'credentials',
    // Typing a Wi-Fi password into your own device yourself is not handing it over.
    exclude: /\b(?:herself|himself|yourself|themselves|myself|wi-?fi)\b/,
    title: 'Asks for a password, PIN or bank login',
    explanation: 'Sending a password or PIN in a message or through a link is a warning sign.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:read|tell|give|send|share|provide|reply with|respond with|enter|type|submit|confirm|verify|need|needs|want|wants|wanted|needed|require|requires|required|sign in with|sign-in with|log ?in(?: again)? with|login with|use|asks? for|asked for|asking for)\b${CL}{0,40}?\b(?:your|the|my|his|her)\s+(?:[a-z']+\s+){0,3}?(?:password|passcode|pin(?: number)?|login (?:details|info\w*|credentials)|credentials|bank login|log-?in|security answers?)\b`,
    ),
  },
  {
    id: 'card_digits_request',
    group: 'credentials',
    title: 'Asks for the numbers on your card',
    explanation: 'Asking for the code on the back of your card is a warning sign.',
    weight: 0.9,
    hard: true,
    patterns: g(
      String.raw`\b(?:give|read|tell|send|provide|need|needs|confirm|enter)\b${CL}{0,50}?\b(?:three|3)\s+digits\b`,
    ),
  },
  {
    id: 'id_details_request',
    group: 'credentials',
    title: 'Asks for personal or bank details',
    explanation: 'Asking for a Social Security, Medicare or bank number by message or phone is a warning sign.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:confirm\w*|send\w*|sent|provid\w+|giv(?:e|es|ing)|gave|reply(?: to this \w+)? with|text\w*|need\w*|verif\w+|updat\w+|submit\w*|ent(?:er|ered|ering)|shar\w+|read\w*|recit\w+|require[sd]?|want\w*|ask\w*)\b${CL}{0,60}?\b(?:insurance (?:number|id|card)|health plan number|plan number|member id|social security(?: number| no\.?)?|ssn|medicare (?:number|card number|id)|(?:bank|checking|savings)\s+account(?: number)?|routing number|account number|full account|date of birth|dob|card number|credit card(?: number)?|debit card(?: number)?|photo of your (?:id|license|passport)|driver's licen[sc]e|bank (?:details|information))`,
    ),
  },
  {
    id: 'personal_info_call',
    group: 'credentials',
    kind: 'call',
    title: 'Asks for personal details about residents',
    explanation: 'A caller asking for phone numbers or details of other people is a warning sign.',
    weight: 0.45,
    patterns: g(
      String.raw`\b(?:asked|asks|asking|wanted|wants|needed|needs|requested)\b${CL}{0,12}?\bfor\b${CL}{0,30}?\b(?:phone numbers?|cell(?: ?phone)? numbers?|home addresses|addresses|emergency contacts?|personal (?:information|details)|full names?)\b`,
    ),
  },
];
