import type { Incident, IncidentChannel, IncidentType } from './types';
import { CHANNEL_PHRASES, TYPE_LABELS, dayDiff } from './types';

export const PATTERN_DAYS = 7;
export const PATTERN_MIN = 3;

export interface Pattern {
  type: IncidentType;
  channel: IncidentChannel;
  count: number;
  isSample: boolean;
  /** "3 similar reports in 7 days: Tech support, by phone." */
  message: string;
}

/**
 * Same type and channel, at least three reports in the 7 calendar days ending today
 * (today and the 6 days before it). Dates are local calendar days. Sample and real
 * records are counted apart, so samples never make a real pattern.
 */
export function findPatterns(incidents: readonly Incident[], today: string): Pattern[] {
  const groups = new Map<string, { type: IncidentType; channel: IncidentChannel; isSample: boolean; count: number }>();
  for (const i of incidents) {
    const age = dayDiff(i.date, today);
    if (age < 0 || age > PATTERN_DAYS - 1) continue;
    const key = `${i.isSample ? 's' : 'r'}|${i.type}|${i.channel}`;
    const g = groups.get(key) ?? { type: i.type, channel: i.channel, isSample: i.isSample, count: 0 };
    g.count++;
    groups.set(key, g);
  }
  return [...groups.values()]
    .filter((g) => g.count >= PATTERN_MIN)
    .sort((a, b) => Number(a.isSample) - Number(b.isSample) || b.count - a.count || a.type.localeCompare(b.type))
    .map((g) => ({
      ...g,
      message: `${g.count} similar reports in ${PATTERN_DAYS} days: ${TYPE_LABELS[g.type]}, ${CHANNEL_PHRASES[g.channel]}.`,
    }));
}
