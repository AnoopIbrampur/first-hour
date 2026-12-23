import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import type { Incident, IncidentChannel, IncidentType, NewIncident } from '@/lib/incidents/types';
import {
  CHANNEL_LABELS,
  INCIDENT_CHANNELS,
  INCIDENT_TYPES,
  TYPE_LABELS,
  isDateString,
} from '@/lib/incidents/types';
import { fieldClass } from './parts';

interface Props {
  today: string;
  initial?: Incident;
  /** Steps carried over from the recovery plan. Only ids. */
  carried?: { stepIds: string[]; doneStepIds: string[] };
  onSave: (value: NewIncident) => void;
  onCancel: () => void;
  saving: boolean;
}

export function IncidentForm({ today, initial, carried, onSave, onCancel, saving }: Props) {
  const [date, setDate] = useState(initial?.date ?? today);
  const [type, setType] = useState<IncidentType>(initial?.type ?? 'other');
  const [channel, setChannel] = useState<IncidentChannel>(initial?.channel ?? 'phone');
  const [label, setLabel] = useState(initial?.residentLabel ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [dateError, setDateError] = useState('');
  const dateRef = useRef<HTMLInputElement>(null);

  const stepIds = initial?.stepIds ?? carried?.stepIds ?? [];
  const doneStepIds = initial?.doneStepIds ?? carried?.doneStepIds ?? [];
  const doneCount = doneStepIds.filter((d) => stepIds.includes(d)).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!isDateString(date)) {
      setDateError('Choose the date it happened.');
      dateRef.current?.focus();
      return;
    }
    if (date > today) {
      setDateError('Choose today or an earlier date.');
      dateRef.current?.focus();
      return;
    }
    setDateError('');
    onSave({
      date,
      type,
      channel,
      status: initial?.status ?? 'open',
      residentLabel: label.trim() || undefined,
      notes: notes.trim() || undefined,
      stepIds,
      doneStepIds,
      isSample: initial?.isSample ?? false,
    });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {initial?.isSample ? <p className="font-bold">This is sample data. Changes stay in this browser.</p> : null}
      <div>
        <label htmlFor="inc-date" className="mb-1 block font-bold">
          Date it happened
        </label>
        <input
          ref={dateRef}
          id="inc-date"
          type="date"
          value={date}
          max={today}
          onChange={(e) => setDate(e.target.value)}
          aria-invalid={dateError ? true : undefined}
          aria-describedby={dateError ? 'inc-date-error' : undefined}
          className={`${fieldClass} sm:max-w-xs`}
        />
        {dateError ? (
          <p id="inc-date-error" role="alert" className="mt-2 font-bold text-urgent">
            {dateError}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="inc-type" className="mb-1 block font-bold">
          What kind of scam
        </label>
        <select id="inc-type" value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={`${fieldClass} sm:max-w-md`}>
          {INCIDENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="inc-channel" className="mb-1 block font-bold">
          How they reached the resident
        </label>
        <select
          id="inc-channel"
          value={channel}
          onChange={(e) => setChannel(e.target.value as IncidentChannel)}
          className={`${fieldClass} sm:max-w-md`}
        >
          {INCIDENT_CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABELS[c]}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="inc-label" className="mb-1 block font-bold">
          Resident label (optional)
        </label>
        <p id="inc-label-hint" className="mb-2 text-ink-soft">
          Use initials or a room nickname, not a full name.
        </p>
        <input
          id="inc-label"
          type="text"
          value={label}
          maxLength={60}
          onChange={(e) => setLabel(e.target.value)}
          aria-describedby="inc-label-hint"
          autoComplete="off"
          className={`${fieldClass} sm:max-w-md`}
        />
      </div>
      <div>
        <label htmlFor="inc-notes" className="mb-1 block font-bold">
          Notes (optional)
        </label>
        <p id="inc-notes-hint" className="mb-2 text-ink-soft">
          Write only what staff need. Do not write card numbers, account numbers, or passwords. We hide numbers that
          look like them.
        </p>
        <textarea
          id="inc-notes"
          value={notes}
          rows={5}
          maxLength={2000}
          onChange={(e) => setNotes(e.target.value)}
          aria-describedby="inc-notes-hint"
          className={fieldClass}
        />
      </div>
      {stepIds.length > 0 ? (
        <p>
          Steps from the plan: {doneCount} of {stepIds.length} done.
        </p>
      ) : null}
      <div className="flex flex-col items-start gap-3 sm:flex-row">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-14 items-center justify-center rounded-sheet bg-action px-6 text-xl font-bold text-white hover:bg-ink disabled:opacity-60"
        >
          Save report
        </button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
