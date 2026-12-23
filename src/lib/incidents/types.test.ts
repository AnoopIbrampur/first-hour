// Dates are local calendar days. These tests run as if the machine were in Los Angeles.
process.env.TZ = 'America/Los_Angeles';

import { beforeAll, describe, expect, it } from 'vitest';
import { findPatterns } from './patterns';
import { addDays, dayDiff, localDateString, localToday } from './types';
import type { Incident } from './types';

beforeAll(() => {
  // Winter in Los Angeles is 8 hours behind UTC. If this fails, the pinned zone did not take.
  expect(new Date(2026, 11, 22, 12).getTimezoneOffset()).toBe(480);
});

function inc(date: string, i: number): Incident {
  return {
    id: `i${i}`,
    createdAt: '2026-12-22T00:00:00.000Z',
    date,
    type: 'tech_support',
    channel: 'phone',
    status: 'open',
    stepIds: [],
    doneStepIds: [],
    isSample: false,
  };
}

describe('local dates in Los Angeles', () => {
  it('an evening in Los Angeles is still today, even when UTC is already tomorrow', () => {
    const evening = new Date('2026-12-23T04:30:00Z'); // 8:30 pm on December 22 in Los Angeles
    expect(evening.toISOString().slice(0, 10)).toBe('2026-12-23');
    expect(localDateString(evening)).toBe('2026-12-22');
  });

  it('just after local midnight is the new day, even when UTC is still yesterday', () => {
    expect(localDateString(new Date('2026-12-23T08:05:00Z'))).toBe('2026-12-23');
    expect(localDateString(new Date('2026-12-23T07:59:00Z'))).toBe('2026-12-22');
  });

  it('localToday reads the clock in the local zone', () => {
    expect(localToday()).toBe(localDateString(new Date()));
  });

  it('counts days across the spring clock change', () => {
    // Clocks move forward on March 8, 2026, so that day has 23 hours.
    expect(dayDiff('2026-03-07', '2026-03-10')).toBe(3);
    expect(addDays('2026-03-07', 3)).toBe('2026-03-10');
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
  });

  it('counts days across the autumn clock change', () => {
    expect(dayDiff('2026-10-31', '2026-11-03')).toBe(3);
    expect(addDays('2026-11-01', -1)).toBe('2026-10-31');
  });

  it('a pattern uses the local day: reports from the last 7 local days count at 8:30 pm', () => {
    const today = localDateString(new Date('2026-12-23T04:30:00Z'));
    expect(today).toBe('2026-12-22');
    const three = [inc('2026-12-22', 1), inc('2026-12-17', 2), inc('2026-12-16', 3)];
    // December 16 is 6 days back: inside. UTC's "tomorrow" would have pushed it out.
    expect(findPatterns(three, today)).toHaveLength(1);
    expect(findPatterns([inc('2026-12-22', 1), inc('2026-12-17', 2), inc('2026-12-15', 3)], today)).toEqual([]);
  });
});
