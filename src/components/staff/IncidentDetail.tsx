import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { usePaths } from '@/lib/demoMode';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { RECOVERY_STEPS } from '@/content/recovery';
import { describeMasked } from '@/lib/privacy/mask';
import { maskIncidentText, StoreError } from '@/lib/incidents/store';
import { stepsText } from '@/lib/incidents/summary';
import { CHANNEL_LABELS, TYPE_LABELS, formatDate, localToday } from '@/lib/incidents/types';
import { ConfirmDialog } from './ConfirmDialog';
import { IncidentForm, type FormFields } from './IncidentForm';
import { LoadProblem, SampleTag, StatusText, wrapClass } from './parts';
import { useStaff } from './StaffContext';

function stepAction(id: string): string {
  return RECOVERY_STEPS.find((s) => s.id === id)?.action ?? 'A saved step that is no longer in the plan.';
}

export function IncidentDetail() {
  const { id = '' } = useParams();
  const { store, incidents, loaded, loadError, run, say, focusTitle } = useStaff();
  const navigate = useNavigate();
  const paths = usePaths();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const firstRender = useRef(true);

  // Opening or leaving the edit form puts the screen reader on the new page heading.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    focusTitle();
  }, [editing, focusTitle]);

  const incident = incidents.find((i) => i.id === id);

  if (loadError) {
    return (
      <div>
        <PageHeading>Report</PageHeading>
        <LoadProblem error={loadError} />
        <Button to={paths('/staff')} variant="secondary">Back to the list</Button>
      </div>
    );
  }
  if (!loaded) {
    return (
      <div>
        <PageHeading>Report</PageHeading>
        <p>Loading…</p>
      </div>
    );
  }
  if (!incident) {
    return (
      <div>
        <PageHeading>Report not found</PageHeading>
        <p className="mb-4">This report is not in this browser. It may have been deleted.</p>
        <Button to={paths('/staff')} variant="secondary">Back to the list</Button>
      </div>
    );
  }

  const title = `${TYPE_LABELS[incident.type]}, ${formatDate(incident.date)}`;

  const save = async (fields: FormFields) => {
    const { masked } = maskIncidentText(fields);
    setSaving(true);
    // Only the fields on the form are changed. Status and steps stay as they are now.
    const ok = await run(() => store.update(incident.id, fields));
    setSaving(false);
    if (!ok) return;
    setEditing(false);
    const hidden = describeMasked(masked);
    say(hidden ? `Report saved. ${hidden}` : 'Report saved.');
  };

  const toggleStep = (stepId: string, done: boolean) =>
    run(
      async () => {
        const fresh = await store.get(incident.id);
        if (!fresh) throw new StoreError('not_found', 'That report is no longer here.');
        const next = new Set(fresh.doneStepIds);
        if (done) next.add(stepId);
        else next.delete(stepId);
        await store.update(incident.id, { doneStepIds: [...next] });
      },
      done ? 'Step marked done.' : 'Step marked not done.',
    );

  if (editing) {
    return (
      <div>
        <PageHeading>Edit report</PageHeading>
        <IncidentForm
          today={localToday()}
          initial={incident}
          saving={saving}
          onSave={(v) => void save(v)}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const rows: [string, ReactNode][] = [
    ['Date', formatDate(incident.date)],
    ['Type', TYPE_LABELS[incident.type]],
    ['How', CHANNEL_LABELS[incident.channel]],
    ['Status', <StatusText key="s" status={incident.status} />],
    ['Steps done', stepsText(incident)],
    ['Resident label', incident.residentLabel ?? 'No label'],
    ['Notes', incident.notes ? <span key="n" className="whitespace-pre-wrap">{incident.notes}</span> : 'No notes'],
  ];

  return (
    <div>
      <PageHeading>{title}</PageHeading>
      {incident.isSample ? (
        <p className="mb-4">
          <SampleTag /> <span className="ml-1">This report is sample data.</span>
        </p>
      ) : null}
      <dl className="m-0 mb-8 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-bold text-ink-soft">{k}</dt>
            <dd className={`m-0 mb-2 sm:mb-0 ${wrapClass}`}>{v}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="steps-h" className="mb-8">
        <h2 id="steps-h" className="mb-2 text-2xl">
          Steps from the plan
        </h2>
        {incident.stepIds.length === 0 ? (
          <p>No steps were saved with this report.</p>
        ) : (
          <ul className="m-0 list-none space-y-1 p-0">
            {incident.stepIds.map((stepId) => (
              <li key={stepId}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    className="mt-1 size-7 shrink-0 accent-action"
                    checked={incident.doneStepIds.includes(stepId)}
                    onChange={(e) => void toggleStep(stepId, e.target.checked)}
                  />
                  <span className={wrapClass}>{stepAction(stepId)}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-stretch">
        <Button onClick={() => setEditing(true)}>Edit report</Button>
        <Button
          variant="secondary"
          onClick={() =>
            void run(
              () => store.update(incident.id, { status: incident.status === 'open' ? 'closed' : 'open' }),
              incident.status === 'open' ? 'Report closed.' : 'Report reopened.',
            )
          }
        >
          {incident.status === 'open' ? 'Close report' : 'Reopen report'}
        </Button>
        <Button variant="secondary" onClick={() => setConfirmDelete(true)}>
          Delete report
        </Button>
        <Button to={paths('/staff')} variant="quiet">
          Back to the list
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Delete this report?"
        confirmLabel="Yes, delete this report"
        cancelLabel="No, keep it"
        onConfirm={() => {
          setConfirmDelete(false);
          void run(() => store.remove(incident.id)).then((ok) => {
            if (!ok) return;
            say('Report deleted.', paths('/staff'));
            navigate(paths('/staff'));
          });
        }}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>{title}</p>
        <p className="font-bold">It cannot be undone.</p>
      </ConfirmDialog>
    </div>
  );
}
