import type { Signal } from '../types';
import { CL, g } from './shared';

const PERSON = String.raw`(?:you|your|him|her|them|me|my|us|our|his|their|everyone|anyone)`;
// Verbs for hurting someone. "beat" only counts as "beat someone up".
const HARM = String.raw`(?:hurt|kill|harm|shoot|stab|beat\s+(?:you|him|her|them|me|us)\s+up|burn|attack|injure|punish|come after)`;
// A word that is not a "not" or "never": "would never hurt you" is reassurance.
const FREE = String.raw`(?!(?:not|never|no)\b)\w+`;

/**
 * Threat of harm. A threat to hurt a person is the most serious sign there is: it is high with
 * or without a request for money, and a "not" elsewhere in the sentence ("if you do not pay, I
 * will hurt you") does not cancel it. Only a "not" or "never" right before the harm verb does
 * ("it won't hurt you", "he would never hurt you"). Everyday uses ("my knee is killing me",
 * "the nurse is at the door") have no threatening speaker and a person as the target.
 */
export const threatSignals: Signal[] = [
  {
    id: 'harm_threat',
    group: 'impersonation',
    title: 'Threatens to hurt you or someone you love',
    explanation: 'A threat of harm is serious and is a warning sign. Do not pay or reply.',
    weight: 0.95,
    hard: true,
    negatable: false,
    // Hurting yourself by accident, or a figure of speech ("they killed us in the second half"), is not a threat.
    exclude: new RegExp(
      [
        ...[['he', 'his'], ['she', 'her'], ['i', 'my'], ['we', 'our'], ['they', 'their']].map(
          ([who, own]) => String.raw`\b${who}\s+(?:\w+\s+){0,2}?(?:hurt|burned|burnt|broke|injured|cut|sprained|strained|twisted|bruised)\s+${own}\s+(?:own\s+)?(?:back|hip|knee|ankle|wrist|hand|arm|leg|shoulder|neck|head|foot|finger|elbow|ribs?|body|eye|face|tooth|thumb)\b`,
        ),
        String.raw`\bkill(?:ed|ing)\s+(?:us|me)\b`,
      ].join('|'),
    ),
    patterns: g(
      // "...or I will hurt your daughter, "said he would hurt me", "or we will kill him"
      String.raw`\b(?:i|we|he|she|they|someone|somebody)(?:'ll|'d)?\s+(?:(?:will|would|can|could|might|may|am going to|are going to|is going to|going to|gonna)\s+)?(?:${FREE}\s+){0,2}?${HARM}\w*\s+(?:\w+\s+){0,2}?${PERSON}\b`,
      // "Your grandson will die if you do not pay"
      String.raw`\b(?:you|your\s+\w+|he|she|they)\s+(?:will|would|could|might|may)\s+(?:die|be\s+(?:hurt|killed|harmed|injured))\b`,
      // "something might happen to your daughter"
      String.raw`\bsomething\s+(?:bad\s+|terrible\s+|awful\s+|unfortunate\s+)?(?:might|could|may|will|would|can|should)\s+happen\s+to\s+${PERSON}\b|\bwould\s+be\s+a\s+shame\s+if\s+(?:something|anything)\b|\byou(?:'ll|\s+will)\s+regret\s+(?:it|this|that)\b|\byou(?:'ll|\s+will)\s+regret\b(?=[^.!?\n]{0,40}\b(?:unless|if\s+you|or\s+else|pay|police|tell|don't|do\s+not)\b)|\b(?:accident|fire)\s+(?:could|might|may|can)\s+happen\b`,
      String.raw`\bthreaten\w*\s+(?:to\s+)?${HARM}\b`,
      // "I know where you live", but not "so I can bring the soup over"
      String.raw`\bi\s+know\s+where\s+(?:you|your\s+\w+|she|he|they)\s+(?:live|work|go|lives|works)\b(?!${CL}{0,60}\b(?:bring|drop|stop by|visit|soup|cookies|flowers|dinner|cake|so i can)\b)|\bknow\s+where\s+${PERSON}\s+(?:family|kids?|children|\w+)\s+(?:live|lives|go|goes|school)\b`,
      // "I am watching you", but not "we are watching you grow"
      String.raw`\b(?:i|we)(?:'m|'re| am| are)\s+watching\s+(?:you|your)\b(?=\s*(?:[.,;!]|$)|\s+(?:closely|every|right now|from|all the time|and|so)\b)`,
      String.raw`\b(?:or|if|unless|otherwise)\b${CL}{0,40}?\b(?:come|show up)\s+(?:to|at)\s+your\s+(?:house|home|door|work)\b`,
      String.raw`\b(?:gun|knife|weapon)s?\b${CL}{0,20}?\b${PERSON}\b`,
    ),
  },
  {
    id: 'harm_at_door',
    group: 'impersonation',
    title: 'Someone is outside and will not leave, or is making demands',
    explanation: 'A person who stays at your door and makes demands is a danger. Do not let them in.',
    weight: 0.9,
    hard: true,
    negatable: false,
    patterns: g(
      String.raw`\bstill\s+(?:outside|at\s+(?:the|my|her|his|our)\s+door)\b${CL}{0,80}?\b(?:demand\w*|cash|money|threat\w*|scared|afraid|terrified|won't\s+leave)\b`,
      String.raw`\b(?:demand\w*|cash|money|threat\w*|scared|afraid|terrified)\b${CL}{0,80}?\bstill\s+(?:outside|at\s+(?:the|my|her|his|our)\s+door)\b`,
      String.raw`\b(?:won't|will\s+not|refus\w+\s+to|would\s+not|wouldn't|not)\s+leave\b${CL}{0,60}?\b(?:door|house|home|porch|apartment|flat|room)\b|\b(?:outside|at)\b${CL}{0,50}?\b(?:won't|will\s+not|would\s+not|refus\w+\s+to)\s+leave\b|\b(?:pushed|shoved|grabbed|hit|hurt|threatened)\s+(?:me|us|her|him|them)\b${CL}{0,80}?\b(?:won't|will\s+not|refus\w+\s+to)\s+leave\b`,
    ),
  },
  {
    // A person who says they may hurt themselves needs care, not a scam warning.
    id: 'self_harm',
    group: 'impersonation',
    title: 'You may be in danger',
    explanation: 'It sounds like you are in a very hard place. You are not alone, and help is available.',
    weight: 0.99,
    hard: true,
    negatable: false,
    patterns: g(
      String.raw`\bi\s+(?:want|wanna|need|am going|'m going|plan|am thinking of|'m thinking of|feel like)\s+(?:to\s+)?(?:kill|hurt|harm)\s+myself\b|\bi\s+(?:want|wish)\s+to\s+(?:die|end it all|end my life|disappear)\b|\b(?:end|take)\s+my\s+(?:own\s+)?life\b|\bsuicid\w+\b|\bi\s+(?:would|'d)\s+be\s+better\s+off\s+dead\b|\bno\s+reason\s+to\s+(?:live|go on)\b|\bno\s+(?:point|reason)\s+(?:in\s+)?(?:living|going\s+on|being\s+alive|carrying\s+on|continuing)\b|\bcan(?:'t|not|\s+not)\s+(?:go|carry)\s+on(?!\s+(?:on\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|tomorrow|today|the\s+\d|\d|a\s+(?:trip|date|walk|vacation|holiday|cruise)|this\s+(?:trip|week|weekend|time)|vacation|holiday|with\s+(?:the|this)\s+(?:trip|plan|meeting)))\b|\b(?:better|best)\s+off\s+without\s+me\b|\bend\s+it\s+all\b|\b(?:don't|do\s+not)\s+want\s+to\s+be\s+(?:here|alive|around)\s+(?:any\s*more|anymore)\b|\b(?:wish|hope)\s+(?:i|that\s+i)\s+(?:was|were|could|would)\s+(?:dead|not\s+here|disappear|never\s+wake\s+up|not\s+wake)\b|\btired\s+of\s+(?:living|being\s+alive|life)\b`,
    ),
  },
];
