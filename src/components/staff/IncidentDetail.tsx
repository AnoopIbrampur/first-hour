import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { describeMasked } from '@/lib/privacy/mask';
import type { MaskKind } from '@/lib/privacy/mask';
import { maskIncidentText } from '@/lib/incidents/store';
import { stepsText } from '@/lib/incidents/summary';
import { CHANNEL_LABELS, TYPE_LABELS, formatDate } from '@/lib/incidents/types';
import type { NewIncident } from '@/lib/incidents/types';
import { ConfirmDialog } from './ConfirmDialog';
import { IncidentForm } from './IncidentForm';
import { SampleTag, StatusText } from './parts';
import { useStaff } from './StaffContext';

export function IncidentDetail() {
  const { id = '' } = useParams();
  const { store, incidents, loaded, loadError, today, run, say } = useStaff();
  const navigate = useNavigate();
  const location = useLocation();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);
  const arrivedMasked = (location.state as { masked?: MaskKind[] } | null)?.masked ?? [];

  const incident = incidents.find((i) => i.id === id);

  if (loadError) {
    return (
      <div>
        <PageHeading>Report</PageHeading>
        <Button to="/staff" variant="secondary">Back to the list</Button>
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
        <Button to="/staff" variant="secondary">Back to the list</Button>
      </div>
    );
  }

  const title = `${TYPE_LABELS[incident.type]}, ${formatDate(incident.date)}`;

  const save = async (value: NewIncident) => {
    const { masked } = maskIncidentText(value);
    setSaving(true);
    const ok = await run(() => store.update(incident.id, value));
    setSaving(false);
    if (!ok) return;
    setEditing(false);
    const hidden = describeMasked(masked);
    say(hidden ? `Report saved. ${hidden}` : 'Report saved.');
    window.scrollTo(0, 0);
  };

  if (editing) {
    return (
      <div>
        <PageHeading>Edit report</PageHeading>
        <IncidentForm
          today={today}
          initial={incident}
          saving={saving}
          onSave={(v) => void save(v)}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  const rows: [string, React.ReactNode][] = [
    ['Date', formatDate(incident.date)],
    ['Type', TYPE_LABELS[incident.type]],
    ['How', CHANNEL_LABELS[incident.channel]],
    ['Status', <StatusText key="s" status={incident.status} />],
    ['Steps done', stepsText(incident)],
    ['Resident label', incident.residentLabel ?? 'No label'],
    ['Notes', incident.notes ? <span key="n" className="whitespace-pre-wrap break-words">{incident.notes}</span> : 'No notes'],
  ];

  return (
    <div>
      <PageHeading>{title}</PageHeading>
      {incident.isSample ? (
        <p className="mb-4">
          <SampleTag /> <span className="ml-1">This report is sample data.</span>
        </p>
      ) : null}
      {arrivedMasked.length > 0 ? <p className="mb-4 font-bold">{describeMasked(arrivedMasked)}</p> : null}
      <dl className="m-0 mb-8 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[11rem_1fr]">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-bold text-ink-soft">{k}</dt>
            <dd className="m-0 mb-2 sm:mb-0">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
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
        <Button to="/staff" variant="quiet">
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
          void run(() => store.remove(incident.id), 'Report deleted.').then((ok) => {
            if (ok) navigate('/staff');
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
