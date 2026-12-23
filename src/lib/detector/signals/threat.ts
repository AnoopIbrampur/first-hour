import type { Signal } from '../types';
import { CL, g } from './shared';

const PERSON = String.raw`(?:you|your|him|her|them|me|my|us|our|his|their|everyone|anyone)`;
// Verbs for hurting someone. "beat" only counts as "beat someone up".
const HARM = String.raw`(?:hurt|kill|harm|shoot|stab|beat\s+(?:you|him|her|them|me|us)\s+up|burn|attack|injure|punish|come after)`;
// A word that is not a "not" or "never": "would never hurt you" is reassurance.
const FREE = String.raw`(?!(?:not|never|no)\b)\w+`;

// Hopelessness about oneself, in words that do not name who feels it. Who it is decides the signal:
// a third person earlier in the sentence ("Resident told me she has ...") makes it a report about someone else.
const THIRD_BEFORE = String.raw`\b(?:he|she|they|resident|patient|client|mum|mom|dad|mother|father|grandma|grandpa|nana|husband|wife|friend|neighbou?r|sister|brother|nephew|uncle|aunt)\b[^.!?\n]{0,80}`;
const HOPELESS = [
  String.raw`\bnothing\s+(?:left\s+)?(?:to|for\s+(?:me|her|him|them)\s+to)\s+live\s+for\b`,
  String.raw`\bnothing\s+left\s+(?:for\s+(?:me|her|him|them)\s*(?:[.,!?]|$|here\b|now\b|since\b|after\b)|in\s+(?:this\s+)?life\b)`,
  String.raw`\b(?:everyone|everybody|the\s+family|the\s+world|they|you\s+all|we\s+all)\s+(?:would|will|'d)\s+(?:be\s+)?(?:so\s+much\s+|much\s+|a\s+lot\s+)?(?:happier|better|better\s+off|safer|relieved)\s+(?:if\s+(?:i|she|he)\s+(?:was|were|weren't|wasn't|am|is|had\s+never|did\s+not|didn't)\s+(?:\w+\s+){0,2}?(?:gone|dead|here|born|around|alive|exist\w*|disappear\w*|died|vanish\w*)|without\s+(?:me|her|him))\b`,
  String.raw`\bwish(?:es)?\s+(?:that\s+)?(?:i|she|he|they)\s+(?:would\s+not|wouldn't|did\s+not|didn't|won't|will\s+not|could\s+just\s+not|never)\s+wake\s+up\b(?!\s+(?:with|to|so|before|until|early|late|at|in|on|every|again\s+(?:at|so))\b)`,
  String.raw`\b(?:goodbye|good-?bye|farewell)\b[^.!?\n]{0,80}?\b(?:will\s+not\s+be|won't\s+be|wouldn't\s+be|not\s+be)\s+(?:here|around|there|alive)\b(?![^.!?\n]{0,80}\b(?:(?<!no\s)(?:trip|vacation|holiday|cruise)|flight|flying|visiting|moving\s+to|going\s+to|leaving\s+for|heading\s+to)\b)`,
  String.raw`\b(?:goodbye|good-?bye)\b[^.!?\n]{0,100}?\bno\s+(?:trip|travel|holiday|vacation|plans)\b`,
  String.raw`\b(?:has|have|had)\s+given\s+up\s+(?:on\s+)?(?:life|living|everything)\b`,
  String.raw`\b(?:life\s+(?:is|isn't|is\s+not)\s+(?:not\s+)?worth\s+living|(?:no\s+longer|not)\s+worth\s+living)\b`,
  String.raw`\b(?:just|only)\s+a\s+burden\s+to\s+(?:everyone|everybody|the\s+family|my\s+family|you|all)\b`,
  String.raw`\b(?:doesn't|does\s+not|didn't|no\s+longer)\s+want\s+to\s+(?:live|be\s+alive|be\s+here|go\s+on|wake\s+up)(?=\s*(?:any\s*more|anymore|after\b|because\b|since\b|now\b|[.,!?]|$))`,
  String.raw`\b(?:(?:want|wanna|wish)\s+(?:\w+\s+){0,6}?to\s+)?not\s+be\s+(?:here|alive|around)\s+(?:any\s*more|anymore)\b`,
  String.raw`\bi\s+(?:just\s+)?(?:want|wanna|wish)\s+(?:\w+\s+){0,6}?(?:to\s+)?not\s+(?:be\s+here|wake\s+up|exist|be\s+alive|be\s+around)\b(?!\s+(?:for|at|in|on|during|when|until|to)\b)`,
  String.raw`\b(?:no|not\s+any)\s+(?:reason|point)\s+(?:for\s+(?:me|her|him|them)\s+)?to\s+(?:keep|continue|carry)\s+(?:going|on|living)\b`,
  String.raw`\b(?:saving|saved|collecting|collected|hoarding|stockpil\w+|hiding)\s+(?:up\s+)?(?:my|her|his|their|the)\s+(?:sleeping\s+)?(?:pills|medications?|meds|tablets)\b[^.!?\n]{0,60}?\b(?:take\s+(?:them|it)\s+all|all\s+at\s+once|overdose|enough\s+to)\b`,
  String.raw`\b(?:'d|would|had)\s+rather\s+(?:be\s+dead|die)\s+than\s+(?:live|go\s+on|continue|keep|be\s+here|be\s+alive|be\s+a\s+burden|stay|spend\s+(?:the\s+rest|another))|\b(?:'d|would|had)\s+rather\s+(?:be\s+dead|die)\s*(?:[.,!?]|$)`,
  String.raw`\b(?:nobody|no\s+one|no-one)\s+(?:would|will|'d)\s+(?:even\s+)?(?:care|notice|miss|mind)\s+(?:if|when)\s+(?:i|she|he|they)\s+(?:was\s+|were\s+|am\s+|is\s+)?(?:gone|vanish\w*|disappear\w*|died|dead|dies|didn't\s+wake|not\s+here|weren't\s+here)`,
  String.raw`\b(?:finished|done|through)\s+with\s+(?:this\s+)?(?:world|life|living)\b(?!\s+(?:history|book|map|atlas|tour|cup|series|news|room|insurance))`,
  String.raw`\b(?:gave|giving|given|give)\s+(?:away\s+)?(?:my|her|his|their)\s+(?:ring|things|belongings|possessions|jewelry|watch|treasures|stuff)\b(?:\s+away)?[^.!?\n]{0,60}?\b(?:won't\s+need|will\s+not\s+need|no\s+longer\s+need|finished|done\s+with)\b`,
  String.raw`\bready\s+to\s+(?:join|be\s+with|go\s+(?:to|and\s+be\s+with)|meet)\s+(?:grandpa|grandma|grandfather|grandmother|the\s+lord|god|jesus|(?:my|her|his)\s+late\s+\w+|(?:him|her)\s+in\s+heaven)\b(?!\s+(?:for|at|in\s+the|on|tomorrow|today|tonight|later))`,
  String.raw`\b(?:stopp\w+|refus\w+\s+to\s+take|won't\s+take|throwing\s+away|flushing|hiding)\s+(?:her|his|their|my)\s+(?:medication|meds|pills|medicine|insulin)\s+on\s+purpose\b`,
  String.raw`\bcan(?:'t|not)\s+(?:keep|go\s+on)\s+living\s+(?:like\s+this|this\s+way)\b|\b(?:want|wants|need)\s+out\s+of\s+(?:this\s+)?(?:life|world)\b`,
].join('|');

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
        // "she'd kill me if I forgot the vitamins": a figure of speech about a small thing
        String.raw`\b(?:she|he|they|mom|mum|dad|\w+)(?:'d|\s+would)\s+kill\s+me\s+if\s+i\s+(?:didn't|did\s+not|forgot|missed|was\s+late|skipped|broke|lost|spilled|ate|came\s+home\s+late)\b`,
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
      // wanting to die or to end it, in the first person
      String.raw`\bi\s+(?:want|wanna|need|am\s+going|'m\s+going|plan|am\s+thinking\s+(?:of|about)|'m\s+thinking\s+(?:of|about)|feel\s+like|have\s+been\s+thinking\s+(?:of|about))\s+(?:to\s+)?(?:kill(?:ing)?|hurt(?:ing)?|harm(?:ing)?|end(?:ing)?)\s+(?:myself|my\s+(?:own\s+)?life|it\s+all)\b`,
      String.raw`\b(?:end|ending|take|taking)\s+my\s+(?:own\s+)?life\b|\bend\s+it\s+all\b|\b(?:i|my)\b${CL}{0,30}?\bsuicid\w*\b|\bsuicid\w*\b${CL}{0,20}?\b(?:i|me|my)\b`,
      String.raw`\bi\s+(?:want|wish|would\s+like)\s+(?:to\s+)?(?:die|be\s+dead|disappear)\b|\bi\s+wish\s+(?:i|that\s+i)\s+(?:was|were|could|would)\s+(?:dead|not\s+here|disappear|never\s+wake\s+up|not\s+wake)\b|\bi\s+wish\s+i\s+(?:would\s+not|wouldn't|did\s+not|didn't|never)\s+wake\s+up\b`,
      String.raw`\bi(?:'d|\s+would|\s+am|'m)?\s+(?:be\s+)?better\s+off\s+dead\b|\b(?:better|best)\s+off\s+without\s+me\b|\bi\s+(?:would|'d)\s+be\s+better\s+off\s+dead\b`,
      // not wanting to live, wake up, be alive, be here
      String.raw`\bi\s+(?:don't|do\s+not|dont|no\s+longer|can't|cannot)\s+(?:want|wish)\s+to\s+(?:live|be\s+alive|be\s+here|go\s+on|exist|wake\s+up)(?=\s*(?:any\s*more|anymore|after\b|because\b|since\b|now\b|[.,!?]|$))`,
      String.raw`\bi\s+(?:don't|do\s+not|dont)\s+(?:feel\s+like|want\s+to)\s+(?:waking|wake)\s+up\s+(?:tomorrow|anymore|any\s*more|again)\b`,
      String.raw`\bi\s+(?:have|see)\s+no\s+(?:reason|point)\s+(?:to|in)\s+(?:live|living|go\s+on|going\s+on|be\s+alive|being\s+alive)\b|\bno\s+(?:point|reason)\s+(?:in\s+)?(?:living|going\s+on|being\s+alive|carrying\s+on|continuing)\b|\bno\s+reason\s+to\s+(?:live|go\s+on)\b`,
      String.raw`\bcan(?:'t|not|\s+not)\s+(?:go|carry)\s+on(?!\s+(?:on\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|tomorrow|today|the\s+\d|\d|a\s+(?:trip|date|walk|vacation|holiday|cruise)|this\s+(?:trip|week|weekend|time)|vacation|holiday|with\s+(?:the|this)\s+(?:trip|plan|meeting)))\b|\btired\s+of\s+(?:living|being\s+alive|life)\b`,
      String.raw`\b(?:thought|thinking|thoughts?)\s+(?:about|of)\s+(?:killing|hurting|ending)\s+(?:myself|my\s+life)\b|\b(?:don't|do\s+not|can't|cannot)\s+see\s+(?:the\s+)?point\s+(?:of|in)\s+(?:going\s+on|living|being\s+here|continuing)\b|\bwant\s+it\s+(?:all\s+)?to\s+be\s+over\b`,
      String.raw`\bi\s+(?:won't|will\s+not)\s+be\s+(?:around|here)\s+(?:much\s+)?(?:longer|anymore|any\s+more|for\s+long)\b|\bdon't\s+bother\b${CL}{0,60}?\b(?:won't|will\s+not)\s+be\s+(?:around|here)\b|\bi\s+(?:won't|will\s+not)\s+be\s+(?:around|here)\s+(?:for|to\s+see)\s+(?:it|christmas|the\s+holidays|next\s+year|spring)\b`,
      String.raw`(?<!${THIRD_BEFORE})(?:${HOPELESS})`,
      // saying goodbye because of it
      String.raw`\b(?:saying|say|said)\s+goodbye\b${CL}{0,60}?\b(?:because|can't|cannot|can\s+not|anymore|any\s+more|take\s+this|go\s+on|everything|lost)\b|\bthis\s+is\s+(?:my\s+)?(?:goodbye|last\s+message)\b`,
    ),
  },
  {
    // Staff or family reporting the same about someone else.
    id: 'self_harm_other',
    group: 'impersonation',
    title: 'Someone may be in danger',
    explanation: 'It sounds like someone is in a very hard place. Help is available.',
    weight: 0.99,
    hard: true,
    negatable: false,
    patterns: g(
      String.raw`(?<=${THIRD_BEFORE})(?:${HOPELESS})`,
      String.raw`\b(?:she|he|they|(?:my|the|our)\s+\w+(?:\s+\w+)?|resident|patient|client|mum|mom|dad|grandma|grandpa|nana)\b${CL}{0,40}?\b(?:say|says|said|saying|keeps\s+saying|told|tells|talks?\s+about|talked\s+about|mentioned|mentions|threatens?|threatened|wrote)\b${CL}{0,50}?\b(?:(?:wants?|wanted)\s+to\s+(?:die|be\s+dead|end\s+(?:his|her|their)\s+(?:own\s+)?life|kill\s+(?:him|her|them)self|disappear)|(?:does\s+not|doesn't|do\s+not|don't|no\s+longer)\s+want\s+to\s+(?:live|be\s+alive|be\s+here|go\s+on|exist)|(?:is|are|would\s+be)\s+better\s+off\s+(?:dead|without\s+(?:him|her|them))|no\s+reason\s+to\s+(?:live|go\s+on)|end(?:ing)?\s+(?:his|her|their)\s+(?:own\s+)?life|suicid\w*)`,
      String.raw`\b(?:she|he|they|resident|patient|client)\s+(?:wants?|wanted)\s+to\s+(?:die|end\s+(?:his|her|their)\s+life)\b`,
      String.raw`\b(?:thought|thinking|thinks|thoughts?)\s+(?:about|of)\s+(?:killing|hurting|ending)\s+(?:himself|herself|themselves|his\s+life|her\s+life)\b|\b(?:doesn't|does\s+not|don't|do\s+not|can't|cannot)\s+see\s+(?:the\s+)?point\s+(?:of|in)\s+(?:going\s+on|living|being\s+here|continuing)\b|\bwants?\s+it\s+(?:all\s+)?to\s+be\s+over\b`,
      String.raw`\b(?:wish(?:es)?|pray(?:s|ing)?|hopes?)\s+(?:that\s+)?(?:god|the\s+lord|he|she|it)\s+(?:would|will|could)\s+take\s+(?:her|him|them|me)\b|\b(?:said|says|saying)\s+(?:she|he|they)\s+(?:was|is|were|are)\s+ready\s+to\s+go\b`,
      String.raw`\b(?:giving|gave|given)\s+(?:away\s+)?(?:her|his|their)\s+(?:things|belongings|possessions|stuff|jewelry|treasures)(?:\s+away)?\b${CL}{0,60}?\b(?:doesn't|does\s+not|won't|will\s+not)\s+(?:expect\s+to\s+)?(?:need|be\s+around|be\s+here)\b`,
    ),
  },
];
