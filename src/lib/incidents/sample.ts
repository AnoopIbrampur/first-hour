import type { NewIncident } from './types';
import { addDays } from './types';

interface Row {
  ago: number;
  type: NewIncident['type'];
  channel: NewIncident['channel'];
  status: NewIncident['status'];
  label?: string;
  notes?: string;
  steps: number;
  done: number;
}

/** Real recovery step ids from src/content/recovery, so a sample report shows real step text. */
const STEP_POOL = [
  'call-bank',
  'change-passwords',
  'trusted-person',
  'keep-evidence',
  'freeze-credit',
  'report-ftc',
  'report-ic3',
  'watch-accounts',
  'check-credit-reports',
];

const ROWS: Row[] = [
  { ago: 0, type: 'tech_support', channel: 'phone', status: 'open', label: 'Room 12', notes: 'Caller said the computer had a virus. A password was shared.', steps: 6, done: 2 },
  { ago: 2, type: 'tech_support', channel: 'phone', status: 'open', label: 'B.T.', notes: 'Same story about a virus. Hung up.', steps: 5, done: 1 },
  { ago: 4, type: 'tech_support', channel: 'phone', status: 'closed', label: 'Garden wing', notes: 'Caller asked to connect to the computer.', steps: 7, done: 7 },
  { ago: 1, type: 'prize', channel: 'text', status: 'open', label: 'M.K.', notes: 'Text said a prize was waiting. A link was not opened.', steps: 4, done: 0 },
  { ago: 9, type: 'bank', channel: 'phone', status: 'closed', label: 'Room 8', notes: 'Caller said to move money to a safe account.', steps: 9, done: 9 },
  { ago: 12, type: 'family_emergency', channel: 'phone', status: 'closed', label: 'R.D.', notes: 'Caller said a grandchild needed bail money.', steps: 8, done: 8 },
  { ago: 15, type: 'delivery', channel: 'text', status: 'closed', label: 'Room 3', steps: 3, done: 3 },
  { ago: 18, type: 'medicare_health', channel: 'mail', status: 'open', label: 'Oak hall', notes: 'Letter asked for a Medicare number.', steps: 5, done: 3 },
  { ago: 24, type: 'romance', channel: 'social_media', status: 'open', label: 'L.P.', notes: 'A new friend online asked for gift cards.', steps: 9, done: 4 },
  { ago: 31, type: 'investment', channel: 'email', status: 'closed', label: 'Room 20', steps: 6, done: 6 },
];

/** About ten invented reports with dates counted back from `today` (YYYY-MM-DD). All are marked as samples. */
export function sampleIncidents(today: string): NewIncident[] {
  return ROWS.map((r) => ({
    date: addDays(today, -r.ago),
    type: r.type,
    channel: r.channel,
    status: r.status,
    residentLabel: r.label,
    notes: r.notes,
    stepIds: STEP_POOL.slice(0, r.steps),
    doneStepIds: STEP_POOL.slice(0, r.done),
    isSample: true,
  }));
}
