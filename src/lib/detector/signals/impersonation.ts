import type { Signal } from '../types';
import { CL, PHONE, g } from './shared';

/**
 * Impersonation group: someone claims to be a bank, an agency, tech support, a relative or a
 * delivery company, or describes a problem that only they can fix. Each of these is
 * moderate or weak alone; the combinations are what matter.
 */
export const impersonationSignals: Signal[] = [
  {
    id: 'account_problem',
    group: 'impersonation',
    title: 'Says there is a problem with your account',
    explanation: 'Scam messages often claim something is locked, suspended or on hold.',
    weight: 0.3,
    patterns: g(
      String.raw`\b(?:your|the)\s+(?:[a-z]+\s+){0,2}?(?:account|card|debit card|credit card|profile|access|login|number|benefits|payment|subscription|package|parcel|order)\b${CL}{0,30}?\b(?:(?:has|have|had)\s+been|is|was|were|are|got|will be)\s+(?:temporarily\s+)?(?:locked|suspended|frozen|blocked|disabled|restricted|compromised|hacked|limited|deactivated|terminated|flagged|on hold|closed|declined|expired|expiring|used (?:in|by|for)|reduced)\b`,
      String.raw`\b(?:ac{1,2}o?u?nt|acct)\b${CL}{0,25}?\b(?:suspend\w*|lock\w*|frozen|block\w*|disabled?|delet\w*|closed|restrict\w*|compromised|hacked|on hold)\b`,
      String.raw`\bplaced on hold\b|\bpayment (?:was |has been )?(?:declined|failed|unsuccessful|rejected)\b`,
      String.raw`\b(?:suspicious|unusual|unauthori[sz]ed|fraudulent|irregular)\s+(?:activity|charges?|log ?in|sign[- ]?in|transactions?|attempts?)\b`,
    ),
  },
  {
    id: 'fraud_dept_claim',
    group: 'impersonation',
    title: 'Says it is a bank fraud or security team',
    explanation: 'Scammers pose as a bank fraud team. Your real bank will let you call it back on a number you already have.',
    weight: 0.3,
    patterns: g(
      String.raw`\b(?:this is|i am|i'm|calling from|call(?:ing)? from|here from|with|from)\s+(?:the\s+|your\s+)?(?:[a-z']+\s+){0,3}?(?:fraud|security|investigat\w+|compliance|risk)\s+(?:\w+\s+)?(?:department|dept|team|office|division|unit|desk)\b`,
    ),
  },
  {
    id: 'arrest_threat',
    group: 'impersonation',
    title: 'Threatens arrest or a warrant',
    explanation: 'Real agencies do not threaten arrest by phone or text to get payment.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:or|unless|otherwise)\s+(?:you\s+)?(?:will\s+|may\s+|could\s+|would\s+)?(?:be\s+)?(?:arrest\w*|deport\w+|jailed|prosecut\w+|sued)\b`,
      String.raw`\bto avoid\s+(?:an?\s+)?(?:arrest\w*|jail|prosecution|deportation|legal action|a warrant)\b`,
      String.raw`\b(?:you|he|she)\s+(?:will|would|may|could)\s+be\s+(?:arrested|jailed|deported|prosecuted)\b`,
      String.raw`\bwarrant\b${CL}{0,30}?\b(?:issued|in your name|for your arrest)\b|\b(?:issued|out)\b${CL}{0,15}?\bwarrant\b`,
    ),
  },
  {
    id: 'ssa_suspended',
    group: 'impersonation',
    title: 'Says your Social Security number is suspended',
    explanation: 'Social Security does not suspend your number or call to threaten you.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:social security|ssn|ssa)\b${CL}{0,40}?\b(?:suspend\w*|blocked|compromised|cancel\w*|used in|involved in|terminated)\b`,
      String.raw`\byour (?:social security )?number\b${CL}{0,20}?\b(?:suspend\w*|blocked|compromised)\b`,
    ),
  },
  {
    id: 'press_key',
    group: 'impersonation',
    title: 'Tells you to press a key to talk to someone',
    explanation: 'Robocalls use "press 1" to find people who will answer.',
    weight: 0.3,
    patterns: g(String.raw`\bpress\s+(?:1|one|2|9)\b`),
  },
  {
    id: 'stay_on_line',
    group: 'impersonation',
    title: 'Tells you not to hang up',
    explanation: 'Scammers keep you on the line so you cannot check with anyone.',
    weight: 0.4,
    negatable: false,
    patterns: g(
      String.raw`\b(?:do not|don't|dont|never)\s+hang up\b`,
      String.raw`\b(?:stay|remain|keep me)\s+on the (?:line|phone)\b`,
    ),
  },
  {
    id: 'tech_alert',
    group: 'impersonation',
    title: 'Claims there is a virus or a tech problem',
    explanation: 'Pop-ups and calls about viruses are a common way to get remote access.',
    weight: 0.55,
    patterns: g(
      String.raw`\b(?:virus|malware|trojan|spyware)\s+(?:detected|found|alert|warning|infection)\b`,
      String.raw`\b(?:your|the)\s+(?:computer|pc|laptop|device|phone|ip address|windows|mac)\b${CL}{0,30}?\b(?:is|has been|was|are)\s+(?:infected|hacked|compromised|sending errors|at risk|blocked|locked)\b`,
      String.raw`\bsending errors\b`,
      String.raw`\b(?:microsoft|windows|apple|norton|mcafee|geek squad)\s+(?:windows\s+)?(?:support|security|technician|technical|tech support|helpdesk|department)\b`,
    ),
  },
  {
    id: 'invoice_phone',
    group: 'impersonation',
    title: 'Says you were charged and gives a number to call',
    explanation: 'Fake charges are used to get you to call a scammer. Look at your own statement instead.',
    weight: 0.55,
    negatable: false,
    patterns: g(
      String.raw`\bif\s+(?:you|this)\s+(?:did\s+not|didn't|do\s+not|don't|was\s+not|wasn't|were\s+not|weren't|is\s+not|isn't)\s+(?:you|authori[sz]e\w*|make|made|recogni[sz]e|place|request|approve|initiate|expect)\b${CL}{0,60}?\bcall\b${CL}{0,25}?${PHONE}`,
      String.raw`\bcall\b${CL}{0,25}?${PHONE}${CL}{0,30}?\b(?:refund|cancel|dispute|stop|reverse)\b`,
    ),
  },
  {
    id: 'call_now',
    group: 'impersonation',
    title: 'Tells you to call a number right away',
    explanation: 'A number in the message goes to the sender, not to the real company.',
    weight: 0.3,
    patterns: g(
      String.raw`\bcall\b${CL}{0,10}?${PHONE}\s+(?:now|immediately|within|right away|at once|today)\b`,
      String.raw`\bcall\s+(?:us|me|this number|the number)?\s*(?:now|immediately)\b`,
    ),
  },
  {
    id: 'family_new_number',
    group: 'impersonation',
    title: 'Says it is a relative with a new number',
    explanation: '"New number" messages are how scammers pretend to be a child or grandchild.',
    weight: 0.5,
    patterns: g(
      String.raw`\b(?:this is|it's|its|here is|texting from|writing from|using|got)\s+(?:my\s+)?new\s+(?:phone\s+)?number\b`,
      String.raw`\bmy\s+(?:new|temporary|other)\s+(?:phone\s+)?number\b`,
      String.raw`\b(?:lost|broke|broken|cracked|dropped|destroyed)\s+my\s+phone\b`,
      String.raw`\bmy\s+phone\s+(?:broke|is broken|died|got (?:lost|broken|stolen|wet)|was (?:lost|stolen|broken))\b`,
      String.raw`\bchanged\s+my\s+number\b|\bsave\s+this\s+number\b`,
    ),
  },
  {
    id: 'family_opener',
    group: 'impersonation',
    title: 'Opens like a grandchild without giving a name',
    explanation: '"Hi grandma, it is me" lets the sender fill in a name once you guess.',
    weight: 0.4,
    patterns: g(
      String.raw`\b(?:hi|hello|hey)\s+(?:grand\w+|nana|papa|mom|mum|mommy|dad|daddy|gran|grams?|gramps|auntie|uncle|aunt)\W+(?:it's|its|this is)\s+me\b`,
    ),
  },
  {
    id: 'family_emergency',
    group: 'impersonation',
    title: 'Tells an emergency story about someone you love',
    explanation: 'Bail, accidents and jail are the stories used in family emergency scams.',
    weight: 0.4,
    patterns: g(
      String.raw`\bbail(?: money| bond)?\b`,
      String.raw`\b(?:got )?(?:in|into) (?:a )?(?:car )?(?:accident|wreck|crash)\b|\bhad a (?:wreck|accident|crash)\b|\bin jail\b`,
    ),
  },
  {
    id: 'family_voice',
    group: 'impersonation',
    title: 'Explains why their voice sounds different',
    explanation: 'Scammers say they have a cold so that a different voice does not give them away.',
    weight: 0.4,
    patterns: g(String.raw`\bvoice (?:is|sounds)\b${CL}{0,20}?\b(?:cold|different|rough|hoarse|funny|weird|sick)\b`),
  },
  {
    id: 'boss_favor',
    group: 'impersonation',
    title: 'Says a boss needs a favor',
    explanation: 'Pretending to be a boss is a common way to ask for gift cards.',
    weight: 0.45,
    patterns: g(
      String.raw`\b(?:boss|ceo|manager|supervisor|director|pastor|priest)\b${CL}{0,25}?\b(?:needs?|wants?)\s+(?:you\s+to\s+|a\s+)?(?:favou?r|help|do)\b`,
    ),
  },
  {
    id: 'delivery_problem',
    group: 'impersonation',
    title: 'Says there is a problem with a delivery',
    explanation: 'Fake delivery notices are a common way to get a fee or card number.',
    weight: 0.3,
    patterns: g(
      String.raw`\b(?:could\s*n[o']t|unable to|failed to|can't|cannot|not able to)\s+(?:be\s+)?deliver\w*\b|\bdelivery\s+(?:attempt\s+)?(?:failed|unsuccessful|problem|issue|exception)\b|\bundeliverable\b|\bincomplete address\b|\bredelivery\b`,
      String.raw`\b(?:package|parcel|shipment)\b${CL}{0,20}?\b(?:on hold|held|returned|stuck|pending)\b|\bconfirm\s+(?:your\s+)?(?:delivery\s+)?address\b`,
    ),
  },
  {
    id: 'toll_notice',
    group: 'impersonation',
    title: 'Says you owe a toll or parking fee',
    explanation: 'Fake toll texts are a common scam. Check with the toll agency yourself.',
    weight: 0.35,
    patterns: g(
      String.raw`\b(?:unpaid|outstanding|overdue|past[- ]due)\s+(?:toll|parking|ticket|citation|violation)s?\b|\btoll\s+(?:balance|notice|fee|violation|charges?)\b`,
    ),
  },
  {
    id: 'utility_threat',
    group: 'impersonation',
    title: 'Threatens to shut off a utility',
    explanation: 'Utility shut-off threats by phone or text are a common scam.',
    weight: 0.4,
    patterns: g(
      String.raw`\b(?:power|electric(?:ity)?|water|gas|service|utilities|cable|internet)\b${CL}{0,30}?\b(?:shut ?off|disconnect\w*|cut off|terminated|turned off|shutoff)\b`,
    ),
  },
  {
    id: 'door_to_door_work',
    group: 'impersonation',
    title: 'A stranger says your home needs repairs',
    explanation: 'Repair offers out of the blue that ask for cash first are a common scam.',
    weight: 0.35,
    patterns: g(
      String.raw`\b(?:noticed|saw|spotted)\b${CL}{0,20}?\byour\s+(?:roof|driveway|gutters?|chimney|siding|trees?)\b`,
    ),
  },
  {
    id: 'claims_to_be',
    group: 'impersonation',
    kind: 'call',
    title: 'The caller said who they were, which cannot be checked',
    explanation: 'Anyone can say they are from a bank, an office or the family.',
    weight: 0.25,
    patterns: g(
      String.raw`\b(?:said|says|claimed|claiming|saying)\s+(?:that\s+)?(?:he|she|they)\s+(?:was|is|were|are)\s+(?:from|with|the|a|an|her|his|your)\b${CL}{0,40}`,
    ),
  },
];
