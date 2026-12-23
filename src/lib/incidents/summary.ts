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
  sampleCount: number;
  includesSample: boolean;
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
  const rows = incidents.filter((i) => inMonth(i, month));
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
    includesSample: false,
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
  s.includesSample = s.sampleCount > 0;
  return s;
}

/** Steps done as "3 of 9". Only planned steps that were ticked count. */
export function stepsText(i: Incident): string {
  const done = i.doneStepIds.filter((d) => i.stepIds.includes(d)).length;
  return `${done} of ${i.stepIds.length}`;
}
