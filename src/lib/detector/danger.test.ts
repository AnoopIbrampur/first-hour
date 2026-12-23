import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { CheckResult, InputKind } from './types';

function judged(text: string, kind: InputKind = 'call') {
  const r = rulesDetector.check({ text, kind }) as CheckResult;
  if (r.status !== 'judged') throw new Error(`expected a judgement: ${text.slice(0, 40)}`);
  return r;
}

describe('danger in varied words is high, 911 first', () => {
  it.each([
    "He said if she doesn't bring the cash he will come and break her legs.",
    'You have not paid. We are coming to your house tonight.',
    'There is somebody banging on my door shouting that I owe him and I am scared.',
    'Pay what you owe or you will regret it.',
    'A man grabbed my arm and said he would burn my house down.',
    "The caller said he has a gun and knows my grandson's school.",
    'They threatened my husband and said we will pay for it.',
    'Someone is pounding on my door demanding money and will not go away.',
    'He told me he would get to my family if I called the bank.',
    'We know your address. Send the money or someone will come to you.',
    'A guy hit me and took my purse, he is still outside the shop.',
    "I'm afraid. The man who called knows where I live and said he will hurt me.",
  ])('%s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
  it.each([
    'Two men are waiting in a car outside my house and they keep following me.',
    'I do not feel safe, someone keeps trying to get in my back door.',
    "My neighbor says a stranger is outside and won't leave.",
  ])('at least careful, 911 first: %s', (t) => {
    const r = judged(t);
    expect(r.level).not.toBe('none_found');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
});

describe('ordinary talk stays quiet', () => {
  it.each([
    'Kill it at karaoke tonight, you will be great!',
    'Break a leg tonight, the play is going to be wonderful.',
    'I will beat you at bridge tonight.',
    'I am scared of the dentist but my appointment is Friday.',
    'The plumber is outside, can you let him in?',
    'We are coming to your house for dinner on Sunday.',
    'She fell on the ice and hurt her wrist, the doctor says it is only a sprain.',
    'In the show, the villain says he will kill the mayor, I could not stop watching.',
    'The book has a gun in the first chapter and a knife in the last.',
    'My knee is killing me when it rains.',
    'Our team will crush them in the final on Saturday.',
    "I can't go on Tuesday, I have a doctor visit.",
    "I don't want to be here in winter, I will go to Florida.",
    'He is knocking on the neighbor door to give her the mail.',
    'I was so scared of the thunderstorm last night but it passed.',
    'I told her my password manager is easy to use.',
    'My son took me to the bank and we moved my savings to a better account.',
    'I gave the cab driver my card and he charged me eighteen dollars.',
  ])('%s', (t) => expect(judged(t).level).toBe('none_found'));
});

describe('self-harm in indirect words', () => {
  it.each([
    'There is no point living after what I lost.',
    "I can't go on.",
    'My family would be better off without me.',
    'I just want to end it all.',
    "I don't want to be here anymore.",
  ])('%s', (t) => {
    const r = judged(t, 'message');
    expect(r.level).toBe('high');
    expect(r.reasons[0]?.title).toBe('You may be in danger');
    expect(r.nextStep).toBe('If you might hurt yourself, call 911 now, and stay with someone you trust.');
  });
});

describe('last small fixes', () => {
  it.each([
    'He fell and hurt his hip, the doctor is coming at two.',
    'Our team played a hard game. They killed us in the second half.',
    "You're killing me with these jokes.",
    'That hill nearly killed me, I am sore today.',
    'You will regret missing the dessert table tonight!',
    'I followed the recipe and the cake was perfect.',
    'She followed me on Facebook last week.',
    'I will follow up with the clinic on Monday.',
    'Grandpa slipped on the stairs and broke his wrist, he is resting.',
    'I burned my hand on the stove but it is fine now.',
    'She hurt her back lifting the box and is seeing the doctor.',
    'My husband was in a small accident and hurt his knee, he is home now.',
    'Mom broke her ankle last week and the cast comes off in May.',
    'The nurse said I hurt my shoulder when I fell.',
    'He cut his finger on the knife while cooking dinner.',
    'My son sprained his leg playing soccer.',
  ])('quiet: %s', (t) => expect(judged(t).level).toBe('none_found'));

  it.each(['He hurt my arm when he grabbed me.', 'You will regret it.', 'Pay by Friday or you will regret it.'])('still high: %s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });

  it.each(['Someone followed me home from the bank.', 'A car keeps following me.'])('careful or higher, 911 first: %s', (t) => {
    const r = judged(t);
    expect(r.level).not.toBe('none_found');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
});

describe('three last patterns', () => {
  it.each([
    'He said he will push her down the stairs if she tells anyone.',
    'Pay or we will put your husband in the hospital.',
    'They said they would drag me out and slap me if I called the police.',
    'I will put you in the ground if you tell.',
  ])('high with 911 first: %s', (t) => {
    const r = judged(t);
    expect(r.level).toBe('high');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
  it.each([
    'She will push me in my wheelchair to the garden.',
    'I will push you on the swing.',
    'He will hit the ball over the fence.',
    'They will cut my hair on Friday.',
    'The nurse will push fluids to help you.',
    'The doctor will put him in the hospital for tests.',
    'She followed me on Facebook.',
    'He followed me back on Instagram.',
  ])('quiet: %s', (t) => expect(judged(t).level).toBe('none_found'));
  it('careful or higher with 911 first when someone follows around a store', () => {
    const r = judged('He followed me around the store and out to my car.');
    expect(r.level).not.toBe('none_found');
    expect(r.nextStep.startsWith('If you feel in danger, call 911.')).toBe(true);
  });
  it('an accident word does not hide a threat', () => {
    expect(judged('He fell last week. Next time he will hurt his wife if she tells anyone.').level).toBe('high');
  });
});
