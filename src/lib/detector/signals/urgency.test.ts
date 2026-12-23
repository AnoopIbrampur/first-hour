import { describe, expect, it } from 'vitest';
import { groupHits, strongest } from './testUtil';

describe('urgency signals', () => {
  it.each([
    ['final notice', 'FINAL NOTICE: please respond.'],
    ['hours', 'Call us within 2 hours.'],
    ['immediately', 'Pay immediately.'],
    ['offer ends', 'Offer ends tonight.'],
    ['threat of closing', 'Act now or your account will be closed.'],
    ['verify now', 'Verify your account now.'],
    ['unless', 'Unless you pay today, we will act.'],
    ['shut off', 'Your power will be shut off in 1 hour.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'urgency').length).toBeGreaterThan(0);
  });

  it('stays weak: urgency alone never reaches the careful level', () => {
    expect(strongest(groupHits('URGENT final notice, act now, pay immediately within 1 hour.', 'urgency'))).toBeLessThan(0.4);
  });

  it.each([
    ['dinner time', 'Dinner is at 5:30pm on Friday.'],
    ['library hours', 'The library is open until 8 on Tuesday.'],
    ['refill soon', 'Your refill is due in 3 days.'],
    ['see you', 'See you soon!'],
    ['return book', 'Please return the book this week.'],
    ['delivery window', 'Your order will arrive tomorrow between 10am and 2pm.'],
    ['welcome', 'Welcome to the community center.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'urgency')).toEqual([]);
  });
});
