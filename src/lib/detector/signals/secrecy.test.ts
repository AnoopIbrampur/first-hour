import { describe, expect, it } from 'vitest';
import { groupHits } from './testUtil';

describe('secrecy signals', () => {
  it.each([
    ['family', "Please don't tell mom and dad."],
    ['bank staff', 'Do not discuss this with anyone at the bank.'],
    ['between us', 'Keep this between us until it is done.'],
    ['reported speech', 'He told her not to call anyone.'],
    ['advisor', 'You must not tell your family or your advisor.'],
    ['our secret', 'This is our little secret.'],
    ['police', 'Do not contact the police.'],
    ['caller said', 'The caller asked her not to tell her children.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'secrecy').length).toBeGreaterThan(0);
  });

  it.each([
    ['surprise party', "Don't tell Grandma, it's a surprise party for her birthday!"],
    ['telling is fine', 'Tell your family about the picnic on Saturday.'],
    ['receipt', 'Please keep the receipt for your records.'],
    ['privacy promise', 'We will not share your information with anyone.'],
    ['doctor', 'You can talk to your doctor about it.'],
    ['front desk', 'Call the front desk if you need help.'],
    ['never share PIN', 'Never tell anyone your PIN.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'secrecy')).toEqual([]);
  });
});
