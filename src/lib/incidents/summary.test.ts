import { describe, expect, it } from 'vitest';
import { leftOutNote, monthsWithData, NO_STEPS, reportsFor, stepsText, summarize } from './summary';
import { RECOVERY_STEPS } from '@/content/recovery';
import { sampleIncidents } from './sample';
import type { Incident } from './types';
import { dayDiff, addDays, localDateString, formatDate, formatMonth, isDateString } from './types';

function inc(over: Partial<Incident> = {}): Incident {
  return {
    id: Math.random().toString(),
    createdAt: '2026-12-01T00:00:00.000Z',
    date: '2026-12-05',
    type: 'bank',
    channel: 'phone',
    status: 'open',
    stepIds: ['a', 'b', 'c'],
    doneStepIds: ['a'],
    isSample: false,
    ...over,
  };
}

describe('summarize', () => {
  const list = [
    inc(),
    inc({ type: 'prize', channel: 'text', status: 'closed', doneStepIds: ['a', 'b', 'c'] }),
    inc({ date: '2026-11-30', type: 'romance' }),
    inc({ isSample: true, stepIds: [], doneStepIds: [] }),
  ];
  const s = summarize(list, '2026-12');

  it('counts only the month, and only real reports when there are some', () => {
    expect(s.total).toBe(2);
    expect(s.byType.bank).toBe(1);
    expect(s.byType.prize).toBe(1);
    expect(s.byType.romance).toBe(0);
  });
  it('counts channel and status', () => {
    expect(s.byChannel.phone).toBe(1);
    expect(s.byChannel.text).toBe(1);
    expect(s.byStatus).toEqual({ open: 1, closed: 1 });
  });
  it('counts steps, ignoring done ids that were never planned', () => {
    expect(s.stepsDone).toBe(4);
    expect(s.stepsPlanned).toBe(6);
    expect(s.allDone).toBe(1);
    expect(s.withSteps).toBe(2);
    expect(summarize([inc({ doneStepIds: ['x', 'y'] })], '2026-12').stepsDone).toBe(0);
  });
  it('leaves samples out when the month has real reports', () => {
    expect(s.includesSample).toBe(false);
    expect(s.sampleCount).toBe(0);
    expect(s.leftOutSamples).toBe(1);
    expect(summarize([inc()], '2026-12').leftOutSamples).toBe(0);
    expect(leftOutNote(1)).toBe('1 sample report is left out.');
    expect(leftOutNote(4)).toBe('4 sample reports are left out.');
  });
  it('counts samples, and says so, when the month has only samples', () => {
    const only = summarize([inc({ isSample: true }), inc({ isSample: true, type: 'prize' })], '2026-12');
    expect(only.total).toBe(2);
    expect(only.includesSample).toBe(true);
    expect(only.sampleCount).toBe(2);
    expect(only.leftOutSamples).toBe(0);
    expect(reportsFor([inc({ isSample: true })], '2026-12').includesSample).toBe(true);
    expect(reportsFor([], '2026-12').includesSample).toBe(false);
  });
  it('handles an empty month', () => {
    const e = summarize([], '2026-01');
    expect(e.total).toBe(0);
    expect(e.stepsPlanned).toBe(0);
  });
});

describe('months and steps text', () => {
  it('lists months newest first and always includes this month', () => {
    expect(monthsWithData([inc({ date: '2026-09-01' }), inc({ date: '2026-11-02' })], '2026-12-22')).toEqual([
      '2026-12',
      '2026-11',
      '2026-09',
    ]);
  });
  it('says "No steps saved" instead of "0 of 0"', () => {
    expect(stepsText(inc({ stepIds: [], doneStepIds: [] }))).toBe(NO_STEPS);
    expect(NO_STEPS).toBe('No steps saved');
  });
  it('writes steps as "3 of 9"', () => {
    expect(stepsText(inc({ stepIds: ['a', 'b', 'c', 'd'], doneStepIds: ['a', 'b', 'c'] }))).toBe('3 of 4');
  });
});

describe('sample data', () => {
  it('makes about ten reports, all marked, dated back from today', () => {
    const today = '2026-12-22';
    const rows = sampleIncidents(today);
    expect(rows.length).toBeGreaterThanOrEqual(9);
    expect(rows.every((r) => r.isSample)).toBe(true);
    expect(rows.every((r) => dayDiff(r.date, today) >= 0)).toBe(true);
    expect(rows.every((r) => isDateString(r.date))).toBe(true);
  });
  it('uses real recovery step ids', () => {
    const ids = new Set(RECOVERY_STEPS.map((s) => s.id));
    for (const r of sampleIncidents('2026-12-22')) for (const id of r.stepIds) expect(ids.has(id)).toBe(true);
  });
});

describe('dates', () => {
  it('uses local calendar days', () => {
    expect(localDateString(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(localDateString(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
  });
  it('adds and measures days across month ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(dayDiff('2026-12-16', '2026-12-22')).toBe(6);
    expect(dayDiff('2027-03-13', '2027-03-14')).toBe(1);
  });
  it('rejects impossible dates', () => {
    expect(isDateString('2026-02-30')).toBe(false);
    expect(isDateString('2026-2-3')).toBe(false);
    expect(isDateString('2026-12-22')).toBe(true);
  });
  it('formats', () => {
    expect(formatDate('2026-12-05')).toBe('December 5, 2026');
    expect(formatMonth('2026-12')).toBe('December 2026');
  });
});
