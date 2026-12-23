import { useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { MAX_LABEL, MAX_NOTES } from '@/lib/incidents/store';
import type { Incident, IncidentChannel, IncidentType } from '@/lib/incidents/types';
import {
  CHANNEL_LABELS,
  INCIDENT_CHANNELS,
  INCIDENT_TYPES,
  TYPE_LABELS,
  isDateString,
  localToday,
} from '@/lib/incidents/types';
import { FieldError, fieldClass } from './parts';

/** What the form fills in. Everything else on a report is left as it is. */
export interface FormFields {
  date: string;
  type: IncidentType;
  channel: IncidentChannel;
  residentLabel: string | undefined;
  notes: string | undefined;
}

interface Props {
  today: string;
  initial?: Incident;
  /** Steps carried over from the recovery plan. Only ids. */
  carried?: { stepIds: string[]; doneStepIds: string[] };
  onSave: (value: FormFields) => void;
  onCancel: () => void;
  saving: boolean;
}

type Errors = { date?: string; type?: string; channel?: string };

export function IncidentForm({ today, initial, carried, onSave, onCancel, saving }: Props) {
  const [date, setDate] = useState(initial?.date ?? today);
  const [type, setType] = useState<IncidentType | ''>(initial?.type ?? '');
  const [channel, setChannel] = useState<IncidentChannel | ''>(initial?.channel ?? '');
  const [label, setLabel] = useState(initial?.residentLabel ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const dateRef = useRef<HTMLInputElement>(null);
  const typeRef = useRef<HTMLSelectElement>(null);
  const channelRef = useRef<HTMLSelectElement>(null);

  const stepIds = initial?.stepIds ?? carried?.stepIds ?? [];
  const doneStepIds = initial?.doneStepIds ?? carried?.doneStepIds ?? [];
  const doneCount = doneStepIds.filter((d) => stepIds.includes(d)).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found: Errors = {};
    // The clock is read again here, in case the page has been open past midnight.
    const now = localToday();
    if (!isDateString(date)) found.date = 'Choose the date it happened.';
    else if (date > now) found.date = 'Choose today or an earlier date.';
    if (type === '') found.type = 'Choose what kind of scam it was.';
    if (channel === '') found.channel = 'Choose how they reached the resident.';
    setErrors(found);
    if (found.date) dateRef.current?.focus();
    else if (found.type) typeRef.current?.focus();
    else if (found.channel) channelRef.current?.focus();
    if (found.date || found.type || found.channel || type === '' || channel === '') return;
    onSave({
      date,
      type,
      channel,
      residentLabel: label.trim() || undefined,
      notes: notes.trim() || undefined,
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
          aria-invalid={errors.date ? true : undefined}
          aria-describedby={errors.date ? 'inc-date-error' : undefined}
          className={`${fieldClass} sm:max-w-xs`}
        />
        <FieldError id="inc-date-error" text={errors.date} />
      </div>
      <div>
        <label htmlFor="inc-type" className="mb-1 block font-bold">
          What kind of scam
        </label>
        <select
          ref={typeRef}
          id="inc-type"
          value={type}
          required
          aria-required="true"
          onChange={(e) => setType(e.target.value as IncidentType | '')}
          aria-invalid={errors.type ? true : undefined}
          aria-describedby={errors.type ? 'inc-type-error' : undefined}
          className={`${fieldClass} sm:max-w-md`}
        >
          <option value="">Choose one</option>
          {INCIDENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <FieldError id="inc-type-error" text={errors.type} />
      </div>
      <div>
        <label htmlFor="inc-channel" className="mb-1 block font-bold">
          How they reached the resident
        </label>
        <select
          ref={channelRef}
          id="inc-channel"
          value={channel}
          required
          aria-required="true"
          onChange={(e) => setChannel(e.target.value as IncidentChannel | '')}
          aria-invalid={errors.channel ? true : undefined}
          aria-describedby={errors.channel ? 'inc-channel-error' : undefined}
          className={`${fieldClass} sm:max-w-md`}
        >
          <option value="">Choose one</option>
          {INCIDENT_CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABELS[c]}
            </option>
          ))}
        </select>
        <FieldError id="inc-channel-error" text={errors.channel} />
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
          maxLength={MAX_LABEL}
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
          maxLength={MAX_NOTES}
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
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-stretch">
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
