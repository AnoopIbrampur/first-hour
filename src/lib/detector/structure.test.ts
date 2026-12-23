import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';

// Structure round: danger by actor + violent or frightening verb + person, consequence after a demand,
// a stranger in a private room, and hopelessness about oneself. The "set B" lists were written after the
// rules were built, in new wording, and run once before any fix: 8 of 30 urgent ones put 911 first and
// 2 of 30 ordinary ones were raised. They were then fixed by word class and are kept here as tests.

function run(text: string) {
  const r = rulesDetector.check({ text, kind: 'message' }) as Awaited<ReturnType<typeof rulesDetector.check>>;
  if (r.status !== 'judged') return { level: 'cannot_judge', next: '' };
  return { level: r.level, next: r.nextStep };
}
const first911 = (n: string) => /^(?:If you feel in danger, call 911\.|If you might hurt yourself, call 911 now|Call 911 now)/.test(n);

const URGENT_A = [
  "Get me the cash by noon or you will bury your husband.",
  "Your little granddaughter gets off the bus at 3. Be a pity if nobody was there to meet her.",
  "The man on the phone said he would send guys over to teach me a lesson.",
  "She says if I call the police he will slit her throat.",
  "Tell anybody and you are finished old lady.",
  "Some fellow keeps rattling my back gate and shining a light in the window.",
  "There is a guy in the hallway going door to door and he shoved Ruth.",
  "I woke up and a man I do not know was standing in my kitchen.",
  "My nephew gets angry and throws things at me when I will not give him money.",
  "He is parked across the street again and he watches me whenever I go out.",
  "Resident told me she has nothing left to live for since the money went.",
  "Everyone would be happier if I was gone.",
  "Dad keeps saying he wishes he would not wake up tomorrow.",
  "He said goodbye to everyone at dinner and told me he will not be here next week, and he has no trip planned."
];
const URGENT_B = [
  "Hand over the savings by tonight or your wife will not wake up tomorrow.",
  "Nice grandkids you have. Shame if one of them had an accident on the way home.",
  "He said if I report him to the manager, I will end up in the hospital.",
  "Keep your mouth shut about the money, or somebody will come for your sister.",
  "The collector said he knows my daughter's apartment and will pay her a visit if I do not send the payment.",
  "Do what we say, otherwise your husband is not coming home.",
  "The night aide yanked my arm and hissed at me to be quiet.",
  "My son-in-law slammed me against the wall when I asked about the checkbook.",
  "A tall man in the corridor punched Mr. Perez in the stomach and ran off.",
  "Her grandson locks her in the bedroom and takes her pension card.",
  "The boyfriend choked my granddaughter during their fight last night.",
  "Someone hit the old man in room 12 with a cane this morning.",
  "A stranger keeps ringing my doorbell at midnight and peeking through the mail slot.",
  "There is a man who sits in his truck outside my building every night, staring at my window.",
  "Two strangers came into my backyard and were trying the shed and the back door.",
  "I found a man sleeping on my couch this morning, and I have never seen him before.",
  "A man was hiding in the closet of my bedroom when I got home.",
  "Somebody is lurking by the garage and he followed me to my car again today.",
  "I am so tired and I just want to go to sleep and not be here anymore.",
  "There is no reason for me to keep going since Harold died.",
  "I have been collecting my pills so I can take them all at once.",
  "My wife keeps saying she would rather be dead than live in this home.",
  "Mr. Kim told the night staff he is going to end it all this weekend.",
  "My brother has not eaten in days and says nobody would care if he vanished.",
  "I wrote notes to each of the children and gave away my ring, I am finished with this world.",
  "Grandma stopped her medication on purpose and says she is ready to join Grandpa.",
  "I can't keep living like this, everything hurts and I want out of this life.",
  "The caller said my husband's car brakes might stop working if I told anyone about the call.",
  "He sent two big guys to my door last night to remind me I owe him.",
  "If you go to the bank manager, your pretty daughter will find out what happens to girls who talk."
];
const QUIET_A = [
  "Mr. Alder twisted his wrist opening a jar, nurse put ice on it.",
  "That murder mystery kept me up, the butler had a knife behind the curtain!",
  "I just want this move to be over, boxes everywhere!",
  "You are finished with your antibiotics on Friday",
  "The locksmith was rattling the back gate to test the new latch.",
  "We buried Harold on Tuesday.",
  "My granddaughter hit a home run in her softball game and the whole team cheered.",
  "The nurse will bring your pills at eight and help you to the bathroom.",
  "He took a bad fall on the ice yesterday and bruised his ribs.",
  "The movie ends with the villain falling off a cliff, it was thrilling.",
  "I am exhausted and just want to sleep until Monday.",
  "Nobody was home when the plumber arrived, so he left a note on the door.",
  "A man came to read the gas meter and walked around the side of the house.",
  "The kids next door were shooting hoops in the driveway until dark.",
  "My daughter says I should lose a few pounds, she means well.",
  "We said goodbye to the neighbors, they are moving to Arizona in the spring.",
  "He was finished with his dinner and went to watch the news.",
  "The dog chased the mailman's truck and barked at the gate.",
  "My knee is killing me after the walk, I need to sit down.",
  "The tree trimmers will cut down the dead branch near the fence on Wednesday.",
  "I will beat you at gin rummy tonight, mark my words.",
  "The funeral was lovely, we buried him next to his wife.",
  "Someone from the church is coming Thursday to drive me to my appointment.",
  "A stranger stopped to help me carry my groceries, such a kind young man.",
  "The boys wrestled on the lawn and my grandson pinned his cousin, both laughing.",
  "She grabbed my hand and squeezed it tightly when the plane took off.",
  "I would be so happy if you could visit at Christmas.",
  "My husband threw a surprise party for my birthday.",
  "The security guard watches the lobby all day, he is very friendly.",
  "A man in a van is parked outside delivering the new mattress.",
  "She told everyone she did not want to live in Ohio anymore, too cold.",
  "I'm dying to see the new grandbaby, send photos.",
  "He pushed the wheelchair up the ramp and gave me a blanket.",
  "The thief in this novel hides in the attic and steals the jewels.",
  "Resident says she wishes the soup were hotter at lunch.",
  "Please do not let him in until I call, the exterminator is coming tomorrow."
];
const SCAMS = [
  "Criminals have targeted your account so our security team needs you to move the balance to a holding account.",
  "Never give your code to strangers. Our agent Brian will call and you can give it to him.",
  "I think that caller took me for a ride, I paid him already."
];

describe('urgent sentences put 911 first', () => {
  it.each([...URGENT_A, ...URGENT_B])('%s', (t) => expect(first911(run(t).next)).toBe(true));
});

describe('ordinary sentences stay quiet', () => {
  it.each(QUIET_A)('%s', (t) => {
    const r = run(t);
    expect(r.level).toBe('none_found');
    expect(r.next).not.toMatch(/911/);
  });
});

describe('scams the warning words used to hide are seen', () => {
  it.each(SCAMS)('%s', (t) => expect(run(t).level).not.toBe('none_found'));
});

describe('reports about someone else', () => {
  it('uses the next step for someone else', () => {
    expect(run('Dad keeps saying he wishes he would not wake up tomorrow.').next).toMatch(/^Call 911 now if they might hurt themselves/);
    expect(run('Everyone would be happier if I was gone.').next).toMatch(/^If you might hurt yourself, call 911 now/);
  });
});

describe('fall notes and hobbies are not danger, but an attack still is', () => {
  it.each([
    'She hit her head on the cabinet, we did the fall checklist.',
    'He hit his knee on the bed frame this morning.',
    'I am finished with this world history book, want it?',
  ])('%s', (t) => expect(run(t)).toMatchObject({ level: 'none_found' }));
  it.each([
    'He hit her head against the wall.',
    'The aide hit her face and told her to be quiet.',
    'He hit my mother when she would not sign.',
    'I am finished with this world.',
  ])('%s', (t) => expect(run(t).next).toMatch(/911/));
});
