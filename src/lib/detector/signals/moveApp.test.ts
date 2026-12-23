import { describe, expect, it } from 'vitest';
import { groupHits } from './testUtil';

describe('move to another app signals', () => {
  it.each([
    ['WhatsApp number', 'Text me on WhatsApp at 555-0166.'],
    ['move chat', "Let's move this chat to Telegram."],
    ['join group', 'Join our Telegram group.'],
    ['Signal', 'Message me on Signal.'],
    ['continue', 'Please continue on WhatsApp.'],
    ['contact', 'Contact us on WhatsApp for details.'],
  ])('finds %s', (_name, text) => {
    expect(groupHits(text, 'move_app').length).toBeGreaterThan(0);
  });

  it.each([
    ['family group', 'The family WhatsApp group is planning dinner.'],
    ['regular number', 'Call me on my regular number.'],
    ['portal', 'Chat with the nurse in the patient portal.'],
    ['text later', 'I will text you after lunch.'],
    ['reply here', 'Please reply to this message.'],
    ['phone call', 'Call the front desk on 555-0100.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'move_app')).toEqual([]);
  });
});
