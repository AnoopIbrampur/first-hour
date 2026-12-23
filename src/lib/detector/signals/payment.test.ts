import { describe, expect, it } from 'vitest';
import { groupHits, strongest } from './testUtil';

describe('payment signals', () => {
  it.each([
    ['gift cards', 'Please buy three Google Play cards and send me the codes.', 0.9],
    ['iTunes cards for a fine', 'You must pay the fine with iTunes gift cards today.', 0.9],
    ['bitcoin machine', 'Go to the bitcoin ATM at the gas station and deposit the cash.', 0.9],
    ['crypto transfer', 'Transfer 0.2 BTC to the address below to release your funds.', 0.9],
    ['courier cash', 'A courier will come to your house to pick up the cash.', 0.9],
    ['gold', 'Buy gold bars and hand them to our agent.', 0.9],
    ['safe account', 'To protect it, move your savings into a safe account I will give you.', 0.9],
    ['blackmail', 'I recorded you on your webcam. Pay or I will send the video to your contacts.', 0.9],
    ['Western Union', 'Send the money by Western Union tonight.', 0.5],
    ['new bank details', 'Our bank details changed, please use the new account for this invoice.', 0.55],
  ])('finds %s', (_name, text, min) => {
    expect(strongest(groupHits(text, 'payment'))).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ['negated gift cards', 'We will never ask you to pay with gift cards.'],
    ['gift card present', 'I will send you a gift card for your birthday.'],
    ['thanks for a present', 'Thanks for the birthday gift card, Grandma!'],
    ['warning about codes and cards', 'Please never give out codes or buy gift cards for a caller.'],
    ['negated bitcoin', 'Do not pay anyone who tells you to use bitcoin.'],
    ['pharmacy', 'Your prescription is ready for pickup.'],
    ['dinner', 'Dinner is at 5pm, please bring a side dish.'],
    ['normal bill', 'Your statement is ready. You can pay online, by mail, or at the office.'],
    ['reunion', 'The pavilion costs 15 dollars per family, bring a check to the reunion.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'payment')).toEqual([]);
  });
});
