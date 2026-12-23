import type { Incident, IncidentChannel, IncidentStatus, IncidentType } from './types';
import { INCIDENT_CHANNELS, INCIDENT_TYPES } from './types';

export interface MonthSummary {
  month: string;
  total: number;
  byType: Record<IncidentType, number>;
  byChannel: Record<IncidentChannel, number>;
  byStatus: Record<IncidentStatus, number>;
  stepsDone: number;
  stepsPlanned: number;
  /** Reports where every planned step is done. Only reports with at least one step count. */
  allDone: number;
  withSteps: number;
  /** Sample reports counted here. Only when the month has no real reports. */
  sampleCount: number;
  includesSample: boolean;
  /** Sample reports left out because the month has real reports. */
  leftOutSamples: number;
}

export const SAMPLE_NOTE = 'Includes sample data';

export function leftOutNote(n: number): string {
  return `${n} sample ${n === 1 ? 'report is' : 'reports are'} left out.`;
}

/**
 * The reports a month's summary and spreadsheet count. When the month has real reports,
 * samples are left out. When it has only samples, they are counted and marked.
 */
export function reportsFor(
  incidents: readonly Incident[],
  month: string,
): { rows: Incident[]; includesSample: boolean; leftOutSamples: number } {
  const inThisMonth = incidents.filter((i) => inMonth(i, month));
  const real = inThisMonth.filter((i) => !i.isSample);
  if (real.length > 0) return { rows: real, includesSample: false, leftOutSamples: inThisMonth.length - real.length };
  return { rows: inThisMonth, includesSample: inThisMonth.length > 0, leftOutSamples: 0 };
}

export const currentMonth = (today: string) => today.slice(0, 7);

export function inMonth(i: Incident, month: string): boolean {
  return i.date.startsWith(`${month}-`);
}

/** Months that have reports, newest first, with the current month always present. */
export function monthsWithData(incidents: readonly Incident[], today: string): string[] {
  const set = new Set(incidents.map((i) => i.date.slice(0, 7)));
  set.add(currentMonth(today));
  return [...set].sort().reverse();
}

function zero<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
}

export function summarize(incidents: readonly Incident[], month: string): MonthSummary {
  const { rows, includesSample, leftOutSamples } = reportsFor(incidents, month);
  const s: MonthSummary = {
    month,
    total: rows.length,
    byType: zero(INCIDENT_TYPES),
    byChannel: zero(INCIDENT_CHANNELS),
    byStatus: { open: 0, closed: 0 },
    stepsDone: 0,
    stepsPlanned: 0,
    allDone: 0,
    withSteps: 0,
    sampleCount: 0,
    includesSample,
    leftOutSamples,
  };
  for (const i of rows) {
    s.byType[i.type]++;
    s.byChannel[i.channel]++;
    s.byStatus[i.status]++;
    const planned = i.stepIds.length;
    const done = i.doneStepIds.filter((d) => i.stepIds.includes(d)).length;
    s.stepsPlanned += planned;
    s.stepsDone += done;
    if (planned > 0) {
      s.withSteps++;
      if (done === planned) s.allDone++;
    }
    if (i.isSample) s.sampleCount++;
  }
  return s;
}

export const NO_STEPS = 'No steps saved';

/** Steps done as "3 of 9". Only planned steps that were ticked count. A report with no steps says so. */
export function stepsText(i: Incident): string {
  if (i.stepIds.length === 0) return NO_STEPS;
  const done = i.doneStepIds.filter((d) => i.stepIds.includes(d)).length;
  return `${done} of ${i.stepIds.length}`;
}
