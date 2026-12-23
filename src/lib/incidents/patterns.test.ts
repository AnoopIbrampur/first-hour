import { describe, expect, it } from 'vitest';
import { findPatterns } from './patterns';
import type { Incident } from './types';

let n = 0;
function inc(date: string, over: Partial<Incident> = {}): Incident {
  return {
    id: `i${n++}`,
    createdAt: '2026-12-22T00:00:00.000Z',
    date,
    type: 'tech_support',
    channel: 'phone',
    status: 'open',
    stepIds: [],
    doneStepIds: [],
    isSample: false,
    ...over,
  };
}

const today = '2026-12-22';

describe('findPatterns', () => {
  it('needs three of the same type and channel', () => {
    expect(findPatterns([inc('2026-12-22'), inc('2026-12-21')], today)).toEqual([]);
    const found = findPatterns([inc('2026-12-22'), inc('2026-12-21'), inc('2026-12-20')], today);
    expect(found).toHaveLength(1);
    expect(found[0]?.message).toBe('3 similar reports in 7 days: Tech support, by phone.');
  });

  it('counts the 7th day back and not the 8th', () => {
    // 2026-12-16 is 6 days before today, so it is the seventh day of the window.
    expect(findPatterns([inc('2026-12-22'), inc('2026-12-19'), inc('2026-12-16')], today)).toHaveLength(1);
    expect(findPatterns([inc('2026-12-22'), inc('2026-12-19'), inc('2026-12-15')], today)).toEqual([]);
  });

  it('ignores reports dated after today', () => {
    expect(findPatterns([inc('2026-12-22'), inc('2026-12-23'), inc('2026-12-24')], today)).toEqual([]);
  });

  it('keeps types and channels apart', () => {
    const list = [inc('2026-12-22'), inc('2026-12-21'), inc('2026-12-20', { channel: 'text' })];
    expect(findPatterns(list, today)).toEqual([]);
    const other = [inc('2026-12-22'), inc('2026-12-21'), inc('2026-12-20', { type: 'bank' })];
    expect(findPatterns(other, today)).toEqual([]);
  });

  it('counts sample and real reports apart', () => {
    const mixed = [
      inc('2026-12-22'),
      inc('2026-12-21'),
      inc('2026-12-20', { isSample: true }),
      inc('2026-12-19', { isSample: true }),
    ];
    expect(findPatterns(mixed, today)).toEqual([]);
    const both = [
      ...Array.from({ length: 3 }, () => inc('2026-12-21')),
      ...Array.from({ length: 4 }, () => inc('2026-12-21', { isSample: true })),
    ];
    const found = findPatterns(both, today);
    expect(found.map((p) => [p.count, p.isSample])).toEqual([
      [3, false],
      [4, true],
    ]);
  });

  it('uses calendar days across a month and year change and daylight saving', () => {
    expect(
      findPatterns([inc('2027-01-02'), inc('2026-12-31'), inc('2026-12-27')], '2027-01-02'),
    ).toHaveLength(1);
    expect(
      findPatterns([inc('2027-03-14'), inc('2027-03-10'), inc('2027-03-07')], '2027-03-14'),
    ).toEqual([]);
    expect(
      findPatterns([inc('2027-03-14'), inc('2027-03-10'), inc('2027-03-08')], '2027-03-14'),
    ).toHaveLength(1);
  });

  it('counts closed reports too', () => {
    const list = [inc('2026-12-22'), inc('2026-12-21', { status: 'closed' }), inc('2026-12-20', { status: 'closed' })];
    expect(findPatterns(list, today)).toHaveLength(1);
  });

  it('words the channel', () => {
    const list = Array.from({ length: 3 }, () => inc('2026-12-22', { type: 'prize', channel: 'computer_popup' }));
    expect(findPatterns(list, today)[0]?.message).toBe(
      '3 similar reports in 7 days: Prize or lottery, in a computer pop-up.',
    );
  });
});
