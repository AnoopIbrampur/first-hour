import type { StoreError } from '@/lib/incidents/store';
import type { Incident, IncidentStatus } from '@/lib/incidents/types';
import type { ReactNode } from 'react';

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

export function FieldError({ id, text }: { id: string; text?: string }) {
  if (!text) return null;
  return (
    <p id={id} role="alert" className="mt-2 font-bold text-urgent">
      {text}
    </p>
  );
}

/** Wraps long unbroken text such as a web address inside its box. */
export const wrapClass = '[overflow-wrap:anywhere]';

/** Why the saved records are not shown. A newer version of the data is never cleared from here. */
export function LoadProblem({ error, children }: { error: StoreError; children?: ReactNode }) {
  return (
    <div role="alert" className="mb-6 rounded-sheet border-l-4 border-caution bg-caution-tint p-4">
      <p className="mb-2 font-bold">{error.message}</p>
      {error.code === 'newer' ? (
        <p>Reload this page.</p>
      ) : (
        <p>
          Your records are not shown. You can clear what is saved here and start again. Clearing removes everything
          saved in this browser.
        </p>
      )}
      {children}
    </div>
  );
}
