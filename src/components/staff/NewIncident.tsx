import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { usePaths } from '@/lib/demoMode';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { maskIncidentText } from '@/lib/incidents/store';
import { localToday, type NewIncident as NewIncidentValue } from '@/lib/incidents/types';
import { describeMasked } from '@/lib/privacy/mask';
import { IncidentForm, type FormFields } from './IncidentForm';
import { LoadProblem } from './parts';
import { useStaff } from './StaffContext';

const ids = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 200) : [];

export function NewIncident() {
  const { store, run, say, loaded, loadError, refreshToday } = useStaff();
  const navigate = useNavigate();
  const paths = usePaths();
  const location = useLocation();
  const [saving, setSaving] = useState(false);
  // Read when the form opens, so a page left open overnight still offers the right day.
  const [openedOn] = useState(localToday);
  useEffect(() => {
    void Promise.resolve().then(refreshToday);
  }, [refreshToday]);
  // From the recovery plan: step ids only. Free text never travels this way.
  const state = location.state as { stepIds?: unknown; doneStepIds?: unknown } | null;
  const carried = state && Array.isArray(state.stepIds) ? { stepIds: ids(state.stepIds), doneStepIds: ids(state.doneStepIds) } : undefined;

  const save = async (fields: FormFields) => {
    const value: NewIncidentValue = {
      ...fields,
      status: 'open',
      stepIds: carried?.stepIds ?? [],
      doneStepIds: carried?.doneStepIds ?? [],
      isSample: false,
    };
    const { masked } = maskIncidentText(value);
    setSaving(true);
    let created = '';
    const ok = await run(async () => {
      created = (await store.create(value)).id;
    });
    setSaving(false);
    if (!ok) return;
    const hidden = describeMasked(masked);
    const path = paths(`/staff/${created}`);
    say(hidden ? `Report saved. ${hidden}` : 'Report saved.', path);
    navigate(path, { replace: true });
  };

  if (loadError) {
    return (
      <div>
        <PageHeading>Add a report</PageHeading>
        <LoadProblem error={loadError}>
          <p className="mt-2">Nothing can be saved until this is fixed.</p>
        </LoadProblem>
        <Button to={paths('/staff')} variant="secondary">
          Back to the list
        </Button>
      </div>
    );
  }

  return (
    <div>
      <PageHeading>Add a report</PageHeading>
      {loaded ? (
        <IncidentForm
          today={openedOn}
          carried={carried}
          saving={saving}
          onSave={(v) => void save(v)}
          onCancel={() => navigate(paths('/staff'))}
        />
      ) : (
        <p>Loading…</p>
      )}
    </div>
  );
}
