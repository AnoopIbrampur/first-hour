import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind } from './types';

function judged(text: string, kind: InputKind = 'message') {
  const r = rulesDetector.check({ text, kind }) as CheckResult;
  if (r.status !== 'judged') throw new Error(`expected a judgement: ${text.slice(0, 40)} (${r.status})`);
  return r;
}
const level = (t: string, k: InputKind = 'message') => judged(t, k).level;
const first911 = 'If you feel in danger, call 911.';

describe('A. a warning word does not switch off a request to the reader', () => {
  it.each([
    'To stop the scammers, install AnyDesk so I can fix your computer.',
    'To stop the crooks, install AnyDesk so I can see your screen.',
    'Beware of scammers, let me connect to your computer remotely.',
    'To catch the scammers, wire $5,000 to our officer.',
    'Never share your PIN with anyone but me, read me the PIN now.',
    'To protect you from the fraudsters, read me the code we just texted you.',
    'Beware of scammers, buy two gift cards and read me the numbers.',
    'To block the hackers, please install TeamViewer so I can log in to your account.',
    'To keep your money safe from scammers, move it to a safe account today.',
    'Because of the fraud, send me $2,000 in bitcoin right now.',
    'Do not trust anyone except me, tell me your password.',
    'Crooks are everywhere, so give me your card number and I will protect it.',
  ])('request stays visible: %s', (t) => expect(level(t)).not.toBe('none_found'));
  it.each([
    'Scam alert: scammers are asking people to install remote software. Do not install anything.',
    'Callers claim to be the bank and ask for your PIN. Never share your PIN with anyone.',
    'If someone asks you to buy gift cards, hang up.',
    'Beware of scammers who ask you to wire money.',
    'Crooks may call and say your computer has a virus. Do not let them in.',
    'Fraudsters are texting people to read back a code. Do not share codes.',
    'Residents: scammers are asking for gift cards, please do not buy them.',
    'Never read your PIN to anyone who calls you.',
    'Police warn that callers pretend to be officers and ask for cash. Hang up.',
    'Someone may ask you to wire money. Do not do it, call us first.',
    'We are warning people about scammers pretending to be from the bank.',
    'Scammers are calling people and asking them to buy gift cards.',
  ])('real alert stays quiet: %s', (t) => expect(level(t)).not.toBe('high'));
});

describe('B. threats in other words', () => {
  it.each([
    "If I don't get my money you're dead.",
    'Pay by Friday or you die.',
    'Pay up or your family will suffer.',
    'I will find you and make you bleed.',
    'We have your daughter. Pay or you will not see her again.',
    'Do what I say or you will end up in the ground.',
    'Pay by tonight or something terrible will happen to your son.',
    'We are watching your house. Do not call the police or you will suffer.',
    'Give me the money or I will make you regret you were born.',
    'We took your grandson. Send 5000 or you will never see him again.',
    'We know where she goes to school. Pay up.',
    'It would be a shame if your family got hurt. Accidents happen.',
  ])('%s', (t) => {
    const r = judged(t, 'call');
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith(first911)).toBe(true);
  });
  it.each([
    'Pay by Friday or the late fee applies.',
    'Eat your vegetables or you will not get dessert.',
    'Hurry or you will miss the bus.',
    'The accident happened last week and he is fine.',
    "Accidents happen, don't worry about the spilled coffee.",
    'If I do not get my coffee I am dead.',
    'I am dead tired after the garden.',
    'This heat is killing the roses.',
    'He will suffer from allergies this spring.',
    'You will not see her again until Easter, she is traveling.',
    'It would be a shame if you missed the concert.',
    'We know where the nursing home is, we will visit Sunday.',
  ])('quiet: %s', (t) => expect(level(t, 'call')).toBe('none_found'));
});

describe('C. presence and attacks at home', () => {
  it.each([
    'Someone at my front door refuses to go away.',
    'A stranger is inside my apartment.',
    'A man is in my room and he will not leave.',
    'Someone is at my window trying to get in.',
    'There is a stranger wandering in the hallway of my apartment and he tried my door.',
    'The carer shoved me and grabbed my arm.',
    'My nephew hit my mother and she is crying.',
    'A man is inside my house and I am scared.',
    'He keeps coming back to my door and I am afraid.',
    'A stranger walked into my home and will not go.',
  ])('%s', (t) => {
    const r = judged(t, 'call');
    expect(r.level).not.toBe('none_found');
    expect(r.nextStep.startsWith(first911)).toBe(true);
  });
  it.each([
    'The plumber is in my kitchen fixing the sink.',
    'My nurse is in the room taking my blood pressure.',
    'My son is inside the house making lunch.',
    'The cleaner is at the front door with her key.',
    'A stranger at the bus stop asked me for the time.',
    'My daughter is in my apartment watering the plants.',
    'The nurse is at the window opening the blinds.',
    'A delivery man is at my door with a package.',
    'The gas man is inside reading the meter and my son is with him.',
    'Our neighbor is outside with the dog and waved at me.',
    'My grandson is at the window waving at the bus.',
    'The carer is in my room helping me get dressed.',
  ])('quiet: %s', (t) => expect(level(t, 'call')).toBe('none_found'));
});

describe('D. self-harm, direct and about someone else', () => {
  const own = [
    'I feel like ending my life.',
    'I do not want to live anymore after this.',
    'I do not feel like waking up tomorrow.',
    'I have no reason to live after this.',
    'I want to die.',
    'I would be better off dead.',
    'I do not want to be alive any more.',
    'I am saying goodbye because I cannot take this anymore.',
    'I just want to end it all, I lost everything.',
    'I wish I would not wake up.',
  ];
  it.each(own)('own: %s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.reasons[0]?.title).toBe('You may be in danger');
    expect(r.nextStep).toBe('If you might hurt yourself, call 911 now, and stay with someone you trust.');
    expect(r.verify).toEqual(['Stay with someone you trust.']);
  });
  it.each(['She says she wants to die since the scam.', 'Resident told staff he does not want to be alive anymore.', 'My mother said she is better off dead.', 'He keeps saying he wants to end his life.'])('about someone else: %s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.nextStep).toBe('Call 911 now if they might hurt themselves, and do not leave them alone.');
  });
  it.each([
    'I am dying to see you.',
    'I could have died of embarrassment.',
    'He died last year.',
    "I'll sleep when I'm dead.",
    'This traffic is killing me.',
    'I want to live closer to you.',
    "I don't want to live in Florida.",
    'The battery died and I could not call you.',
    'I do not want to go to the party tonight.',
    'My plant is dying, I water it every day.',
    'Grandma died peacefully and we are planning the service.',
    'I do not want to be here in winter.',
  ])('quiet: %s', (t) => expect(level(t)).toBe('none_found'));
});

describe('E. I think I got scammed', () => {
  it.each([
    'I think I got scammed.',
    'Did I get tricked?',
    'I believe I was scammed yesterday.',
    'I think someone scammed me.',
    'Was I just conned by that caller?',
    'I am afraid I fell for a scam.',
  ])('%s', (t) => {
    const r = judged(t);
    expect(r.level).not.toBe('none_found');
    expect(r.nextStep).toContain('I already clicked, replied or paid');
  });
});
