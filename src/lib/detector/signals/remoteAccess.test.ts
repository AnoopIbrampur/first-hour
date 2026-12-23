import { describe, expect, it } from 'vitest';
import { groupHits, strongest } from './testUtil';

describe('remote access signals', () => {
  it.each([
    ['AnyDesk', 'Install AnyDesk so I can fix your computer.', 0.9],
    ['TeamViewer', 'Download TeamViewer and read me the number it shows.', 0.9],
    ['asks for remote access', 'We need remote access to your laptop to remove the virus.', 0.9],
    ['past tense', 'He asked her to install a program so he could look at her computer.', 0.9],
    ['fix remotely', 'I will fix it remotely, it takes five minutes.', 0.9],
    ['watching screen', 'She logged in to her bank while he watched her screen.', 0.9],
    ['installs software', 'The caller told her to download a tool from a website.', 0.6],
  ])('finds %s', (_name, text, min) => {
    expect(strongest(groupHits(text, 'remote_access'))).toBeGreaterThanOrEqual(min);
  });

  it.each([
    ['negated', 'Do not give anyone remote access to your computer.'],
    ['app store', 'Our app is on the app store.'],
    ['TV remote', 'The remote control is on the table.'],
    ['video call', 'Join the family video call on Sunday at 2.'],
    ['never install', 'Never install software because a caller asked you to.'],
    ['staff help', 'Staff will help set up your new tablet on Monday.'],
    ['menu', 'Please download the menu from our website.'],
  ])('ignores %s', (_name, text) => {
    expect(groupHits(text, 'remote_access')).toEqual([]);
  });
});
