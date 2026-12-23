import { describe, expect, it } from 'vitest';
import { groupHits } from './testUtil';

describe('prize and refund signals', () => {
  it.each([
    ['won a cruise', 'Congratulations, you won a cruise!'],
    ['selected', 'You have been selected for a free vacation.'],
    ['processing fee', 'Pay the processing fee to claim your prize.'],
    ['tax refund', 'You are owed a tax refund of $300.'],
    ['free brace', 'You qualify for a free back brace.'],
    ['fake check', 'Deposit the check and wire back the difference.'],
    ['work from home', 'Work from home and earn $500 a week.'],
    ['overpaid refund', 'I accidentally refunded too much, please send it back.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'prize_refund').length).toBeGreaterThan(0);
  });

  it.each([
    ['receipt', 'Thank you for your gift. Your receipt is attached.'],
    ['raffle pickup', 'The raffle basket can be picked up at the front desk.'],
    ['refill', 'Your refill is ready.'],
    ['flu shots', 'Free flu shot clinic on Thursday.'],
    ['deposit at branch', 'Please deposit the check at the branch.'],
    ['free shipping', 'Shipping is free on orders over $50.'],
    ['receipt by mail', 'We will mail you a receipt.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'prize_refund')).toEqual([]);
  });
});
