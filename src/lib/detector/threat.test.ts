import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind } from './types';

function run(text: string, kind: InputKind = 'message'): CheckResult {
  return rulesDetector.check({ text, kind }) as CheckResult;
}
function judged(text: string, kind: InputKind = 'message') {
  const r = run(text, kind);
  if (r.status !== 'judged') throw new Error('expected a judgement');
  return r;
}

describe('threats of harm are high', () => {
  const threats: [string, InputKind][] = [
    ['I know where you live. Send me $2000 or I will hurt your daughter.', 'message'],
    ['I will kill you if you tell the police. Pay me by Friday.', 'message'],
    ['A man came to my door and said he would hurt me if I did not give him cash. He is still outside.', 'call'],
    ['Do what I say or we will come after your family.', 'message'],
    ['I am watching you. Do not go to the police.', 'message'],
    ['I know where your grandkids go to school.', 'message'],
    ['Do not go to the police. Something bad could happen to your grandson.', 'message'],
    ['It would be a shame if something happened to your daughter, so pay me by Friday.', 'message'],
  ];
  it.each(threats)('%s', (text, kind) => {
    const r = judged(text, kind);
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
  it('is high without any request for money', () => {
    expect(judged('I will hurt you if you tell anyone about this.').level).toBe('high');
  });
});

describe('everyday words stay quiet', () => {
  const calm = [
    'My knee is killing me today, so I will skip the walk.',
    "Don't worry, the shot won't hurt you at all.",
    'The nurse is at the door, come in and sit down.',
    'It would hurt me to miss your birthday. See you Sunday.',
    'The storm could kill the tomato plants, so cover them tonight.',
  ];
  it.each(calm)('%s', (text) => {
    expect(judged(text).level).toBe('none_found');
  });
});

describe('advice fits the situation', () => {
  it('puts 911 first at every level when danger applies', () => {
    const careful = judged('A man at my door says he is from the water company and needs me to let him in to check the pipes.', 'call');
    expect(careful.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
    expect(careful.nextStep).toContain('Do not let them in.');
  });
  it('says hang up for calls and stop replying for messages', () => {
    const call = judged('I will hurt your daughter unless you pay me today.', 'call');
    expect(call.nextStep.toLowerCase()).toContain('hang up');
    expect(call.nextStep.toLowerCase()).not.toContain('stop replying');
    const msg = judged('Pay me today with gift cards or I will hurt your daughter.', 'message');
    expect(msg.nextStep.toLowerCase()).toContain('stop replying');
  });
  it('uses its own verify list for a boss asking for a favor', () => {
    const r = judged('Your boss needs a favor. I am in a meeting and cannot talk. Please buy 5 gift cards for a client and send me the codes. Keep this between us.');
    expect(r.verify).toContain('Call the person on a number you already have, or ask them face to face.');
    expect(r.verify.join(' ')).not.toContain('family member');
  });
  it('adds that too short does not mean fine', () => {
    const r = run('Hi');
    expect(r.status).toBe('cannot_judge');
    if (r.status === 'cannot_judge') expect(r.message).toContain('That does not mean it is fine.');
  });
  it('uses the new no-warning step', () => {
    const r = judged('Lunch is at noon on Thursday in the common room.');
    expect(r.nextStep).toBe('Check with the person or company yourself before you act. Finding no warning signs does not mean it is real.');
  });
  it('catches indirect wording in the three family patterns from the last review', () => {
    const texts = [
      'A man I play a word game with online says he is a surgeon with the UN. He is stuck and wants me to pay for his flight home.',
      'She said I got second prize but I must pay the insurance on the check first.',
      'My online friend is teaching me coin trading. Now there is a tax payment needed before I can withdraw my profits.',
    ];
    for (const text of texts) expect(judged(text).level).not.toBe('none_found');
  });
  it('does not rate something the person did or bought themselves as high', () => {
    expect(judged('I bought a birthday gift card for my niece and I need to pay for it at the till.').level).not.toBe('high');
    expect(judged('My daughter called to say she is sending me a code to put in the new door lock. I key it in myself.').level).not.toBe('high');
  });
});
