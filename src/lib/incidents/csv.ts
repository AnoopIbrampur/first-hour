import type { Incident } from './types';
import { CHANNEL_LABELS, STATUS_LABELS, TYPE_LABELS } from './types';
import { stepsText, inMonth } from './summary';

const BOM = '\uFEFF';
// After whitespace and control characters, a cell must not start with a formula character.
// Includes the fullwidth look-alikes for = + - and @.
// eslint-disable-next-line no-control-regex
const FORMULA = /^[\s\u0000-\u001f\u007f\u200b-\u200f\ufeff]*[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/;

/** Stops spreadsheets from running a cell as a formula, then quotes it as RFC 4180 asks. */
export function csvCell(value: string): string {
  const safe = FORMULA.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const CSV_HEADERS = ['Date', 'Type', 'Channel', 'Status', 'Steps done', 'Resident label', 'Notes', 'Sample'] as const;

export const SAMPLE_NOTE = 'Includes sample data';

/** CSV text for the reports in one month. UTF-8 with a byte order mark, CRLF line ends. */
export function toCsv(incidents: readonly Incident[], month: string): string {
  const rows = incidents.filter((i) => inMonth(i, month)).sort((a, b) => a.date.localeCompare(b.date));
  const lines = [CSV_HEADERS.map(csvCell).join(',')];
  for (const i of rows) {
    lines.push(
      [
        i.date,
        TYPE_LABELS[i.type],
        CHANNEL_LABELS[i.channel],
        STATUS_LABELS[i.status],
        stepsText(i),
        i.residentLabel ?? '',
        i.notes ?? '',
        i.isSample ? 'Sample' : '',
      ]
        .map(csvCell)
        .join(','),
    );
  }
  if (rows.some((i) => i.isSample)) lines.push([SAMPLE_NOTE, ...Array<string>(CSV_HEADERS.length - 1).fill('')].map(csvCell).join(','));
  return BOM + lines.join('\r\n') + '\r\n';
}

export function csvFileName(month: string): string {
  return `incidents-${month}.csv`;
}
