import { describe, expect, it } from 'vitest';
import { groupHits } from './testUtil';

describe('impersonation signals', () => {
  it.each([
    ['account locked', 'Your account has been locked.'],
    ['fraud department', 'This is Sam from the fraud department at your bank.'],
    ['arrest threat', 'Pay now or you will be arrested today.'],
    ['virus', 'VIRUS DETECTED. Call Microsoft support now.'],
    ['grandchild opener', "Hi grandma its me, I'm in jail."],
    ['new number', 'Mom this is my new number, my phone broke.'],
    ['undelivered', 'Your package could not be delivered.'],
    ['toll', 'You have an unpaid toll balance.'],
    ['utility', 'Your electricity will be shut off unless you pay today.'],
    ['boss', 'Your boss needs a favor right now.'],
    ['fake charge', 'If you did not authorize this, call 555-0113.'],
    ['press one', 'Press 1 to speak to an agent.'],
    ['call said who', 'The man said he was from the county.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'impersonation', 'call').length).toBeGreaterThan(0);
  });

  it.each([
    ['delivered', 'Your package was delivered to the front desk.'],
    ['lunch', "Lunch with Mom on Sunday, I'll bring photos."],
    ['alarm test', 'The fire alarm test is tomorrow.'],
    ['appointment', 'Your appointment is on Tuesday.'],
    ['running late', "Hi Dad, I'm running late."],
    ['statement', 'Your account statement is ready.'],
    ['verify yourself', 'Call the number on the back of your card.'],
    ['roof repair', 'The roof repair is scheduled for Monday.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'impersonation', 'call')).toEqual([]);
  });
});
