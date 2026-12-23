import type { MonthSummary } from '@/lib/incidents/summary';
import {
  CHANNEL_LABELS,
  INCIDENT_CHANNELS,
  INCIDENT_TYPES,
  STATUS_LABELS,
  TYPE_LABELS,
} from '@/lib/incidents/types';

export interface SummaryRow {
  label: string;
  value: string;
}

/** The four tables, as plain rows. Screen and print both use them. */
export function summaryTables(s: MonthSummary): { title: string; head: string; rows: SummaryRow[] }[] {
  return [
    {
      title: 'By type',
      head: 'Type',
      rows: INCIDENT_TYPES.map((t) => ({ label: TYPE_LABELS[t], value: String(s.byType[t]) })),
    },
    {
      title: 'By how they reached the resident',
      head: 'How',
      rows: INCIDENT_CHANNELS.map((c) => ({ label: CHANNEL_LABELS[c], value: String(s.byChannel[c]) })),
    },
    {
      title: 'By status',
      head: 'Status',
      rows: (['open', 'closed'] as const).map((k) => ({ label: STATUS_LABELS[k], value: String(s.byStatus[k]) })),
    },
    {
      title: 'Steps completed',
      head: 'Measure',
      rows: [
        { label: 'Steps done', value: `${s.stepsDone} of ${s.stepsPlanned}` },
        { label: 'Reports with every step done', value: `${s.allDone} of ${s.withSteps}` },
      ],
    },
  ];
}
