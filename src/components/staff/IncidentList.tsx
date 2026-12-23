import { useState } from 'react';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { findPatterns } from '@/lib/incidents/patterns';
import { sampleIncidents } from '@/lib/incidents/sample';
import { ConfirmDialog } from './ConfirmDialog';
import { IncidentRows } from './IncidentRows';
import { SampleTag } from './parts';
import { useStaff } from './StaffContext';

export function IncidentList() {
  const { store, incidents, loaded, loadError, today, run } = useStaff();
  const [confirmAll, setConfirmAll] = useState(false);

  const sorted = [...incidents].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const sampleCount = incidents.filter((i) => i.isSample).length;
  const patterns = findPatterns(incidents, today);

  const deleteAll = async () => {
    setConfirmAll(false);
    await run(() => store.clear(), 'All data in this browser was deleted.');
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
        <div role="alert" className="mb-6 rounded-sheet border-l-4 border-caution bg-caution-tint p-4">
          <p className="mb-2 font-bold">{loadError.message}</p>
          <p>
            Your records are not shown. You can clear what is saved here and start again. Clearing removes everything
            saved in this browser.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setConfirmAll(true)}>
          Clear saved records
        </Button>
        {dialog}
      </div>
    );
  }

  return (
    <div>
      <PageHeading>Incident list</PageHeading>
      <div className="mb-6 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
        <Button to="/staff/new">Add a report</Button>
        <Button to="/staff/summary" variant="secondary">
          Monthly summary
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
          <div className="flex flex-col items-start gap-3 sm:flex-row">
            <Button to="/staff/new" variant="secondary">
              Add a report
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                void run(async () => {
                  for (const s of sampleIncidents(today)) await store.create(s);
                }, 'Sample data added. Every sample report is marked Sample.')
              }
            >
              Load sample data
            </Button>
          </div>
        </section>
      ) : (
        <IncidentRows incidents={sorted} />
      )}

      {loaded && sorted.length > 0 ? (
        <section aria-label="Data actions" className="mt-8 flex flex-col items-start gap-3 border-t border-rule pt-6 sm:flex-row sm:flex-wrap">
          {sampleCount === 0 ? (
            <Button
              variant="secondary"
              onClick={() =>
                void run(async () => {
                  for (const s of sampleIncidents(today)) await store.create(s);
                }, 'Sample data added. Every sample report is marked Sample.')
              }
            >
              Load sample data
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() =>
                void run(async () => {
                  for (const i of incidents.filter((x) => x.isSample)) await store.remove(i.id);
                }, `${sampleCount} sample ${sampleCount === 1 ? 'report was' : 'reports were'} removed.`)
              }
            >
              Remove sample data
            </Button>
          )}
          <Button variant="quiet" onClick={() => setConfirmAll(true)}>
            Delete all data
          </Button>
        </section>
      ) : null}
      {dialog}
    </div>
  );
}
