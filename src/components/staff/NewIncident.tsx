import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { PageHeading } from '@/components/PageHeading';
import { maskIncidentText } from '@/lib/incidents/store';
import type { NewIncident as NewIncidentValue } from '@/lib/incidents/types';
import { IncidentForm } from './IncidentForm';
import { useStaff } from './StaffContext';

const ids = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 200) : [];

export function NewIncident() {
  const { store, today, run } = useStaff();
  const navigate = useNavigate();
  const location = useLocation();
  const [saving, setSaving] = useState(false);
  // From the recovery plan: step ids only. Free text never travels this way.
  const state = location.state as { stepIds?: unknown; doneStepIds?: unknown } | null;
  const carried = state && Array.isArray(state.stepIds) ? { stepIds: ids(state.stepIds), doneStepIds: ids(state.doneStepIds) } : undefined;

  const save = async (value: NewIncidentValue) => {
    const { masked } = maskIncidentText(value);
    setSaving(true);
    let created = '';
    const ok = await run(async () => {
      created = (await store.create(value)).id;
    }, 'Report saved.');
    setSaving(false);
    if (ok) navigate(`/staff/${created}`, { state: { masked }, replace: true });
  };

  return (
    <div>
      <PageHeading>Add a report</PageHeading>
      <IncidentForm
        today={today}
        carried={carried}
        saving={saving}
        onSave={(v) => void save(v)}
        onCancel={() => navigate('/staff')}
      />
    </div>
  );
}
