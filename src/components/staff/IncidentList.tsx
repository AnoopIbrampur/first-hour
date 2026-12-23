import { useState } from 'react';
import { useDemo, usePaths } from '@/lib/demoMode';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { findPatterns } from '@/lib/incidents/patterns';
import { sampleIncidents } from '@/lib/incidents/sample';
import { ConfirmDialog } from './ConfirmDialog';
import { LoadProblem } from './parts';
import { IncidentRows } from './IncidentRows';
import { SampleTag } from './parts';
import { useStaff } from './StaffContext';

export function IncidentList() {
  const { store, incidents, loaded, loadError, unreadable, today, run } = useStaff();
  const demo = useDemo();
  const paths = usePaths();
  const [confirmAll, setConfirmAll] = useState(false);

  const sorted = [...incidents].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const sampleCount = incidents.filter((i) => i.isSample).length;
  const patterns = findPatterns(incidents, today);

  const deleteAll = async () => {
    setConfirmAll(false);
    await run(() => store.clear(), 'All data in this browser was deleted.', { focus: true });
  };

  const loadSamples = () =>
    void run(
      () => store.createMany(sampleIncidents(today)),
      'Sample data added. Every sample report is marked Sample.',
      { focus: true },
    );

  const removeSamples = () => {
    const ids = incidents.filter((x) => x.isSample).map((x) => x.id);
    void run(
      () => store.removeMany(ids),
      `${ids.length} sample ${ids.length === 1 ? 'report was' : 'reports were'} removed.`,
      { focus: true },
    );
  };

  const dialog = (
    <ConfirmDialog
      open={confirmAll}
      title="Delete all data?"
      confirmLabel="Yes, delete all data"
      cancelLabel="No, keep my records"
      onConfirm={() => void deleteAll()}
      onCancel={() => setConfirmAll(false)}
    >
      <p>This removes every report saved in this browser, including sample data.</p>
      <p className="font-bold">It cannot be undone.</p>
    </ConfirmDialog>
  );

  if (loadError) {
    return (
      <div>
        <PageHeading>Incident list</PageHeading>
        <LoadProblem error={loadError} />
        {loadError.code === 'newer' ? null : (
          <Button variant="secondary" onClick={() => setConfirmAll(true)}>
            Clear saved records
          </Button>
        )}
        {dialog}
      </div>
    );
  }

  return (
    <div>
      <PageHeading>Incident list</PageHeading>
      <div className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-stretch">
        <Button to={paths('/staff/new')}>Add a report</Button>
        <Button to={paths('/staff/summary')} variant="secondary">
          Monthly summary
        </Button>
        <Button to={paths('/front-desk')} variant="secondary">
          Front-desk sheet
        </Button>
      </div>

      {patterns.length > 0 ? (
        <section aria-labelledby="patterns-h" className="mb-6 rounded-sheet border-l-4 border-caution bg-caution-tint p-4">
          <h2 id="patterns-h" className="mb-2 text-2xl">
            Similar reports
          </h2>
          <ul className="m-0 list-none space-y-2 p-0">
            {patterns.map((p) => (
              <li key={`${p.isSample}${p.type}${p.channel}`}>
                {p.message} {p.isSample ? <SampleTag /> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {!loaded ? (
        <p>Loading…</p>
      ) : sorted.length === 0 ? (
        <section aria-labelledby="empty-h" className="rounded-sheet border-2 border-rule p-4">
          <h2 id="empty-h" className="mb-2 text-2xl">
            No reports yet
          </h2>
          <p className="mb-4">Add a report, or load sample data to see how this page works.</p>
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-stretch">
            <Button to={paths('/staff/new')} variant="secondary">
              Add a report
            </Button>
            <Button variant="secondary" onClick={loadSamples}>
              Load sample data
            </Button>
          </div>
        </section>
      ) : (
        <IncidentRows incidents={sorted} />
      )}

      {loaded && (sorted.length > 0 || unreadable > 0) ? (
        <section aria-label="Data actions" className="mt-8 flex flex-col items-start gap-3 border-t border-rule pt-6 sm:flex-row sm:flex-wrap sm:items-stretch">
          {sorted.length === 0 ? null : sampleCount === 0 ? (
            <Button variant="secondary" onClick={loadSamples}>
              Load sample data
            </Button>
          ) : (
            <Button variant="secondary" onClick={removeSamples}>
              Remove sample data
            </Button>
          )}
          {demo ? null : (
            <Button variant="quiet" onClick={() => setConfirmAll(true)}>
              Delete all data
            </Button>
          )}
        </section>
      ) : null}
      {dialog}
    </div>
  );
}
