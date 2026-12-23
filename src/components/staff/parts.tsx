import type { Incident, IncidentStatus } from '@/lib/incidents/types';

export function SampleTag() {
  return (
    <span className="inline-block whitespace-nowrap rounded-sheet border-2 border-caution bg-caution-tint px-2 text-lg font-bold leading-snug text-caution">
      Sample
    </span>
  );
}

export function StatusText({ status }: { status: IncidentStatus }) {
  return (
    <span className="whitespace-nowrap">
      <span aria-hidden="true">{status === 'open' ? '○ ' : '✓ '}</span>
      {status === 'open' ? 'Open' : 'Closed'}
    </span>
  );
}

export function residentText(i: Incident): string {
  return i.residentLabel ?? 'No label';
}

export const fieldClass =
  'min-h-12 w-full rounded-sheet border-2 border-edge bg-sheet px-3 py-2 text-xl text-ink';
