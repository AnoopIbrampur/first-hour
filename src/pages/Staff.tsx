import { Route, Routes } from 'react-router';
import { IncidentDetail } from '@/components/staff/IncidentDetail';
import { IncidentList } from '@/components/staff/IncidentList';
import { NewIncident } from '@/components/staff/NewIncident';
import { StaffProvider, useStaff } from '@/components/staff/StaffContext';
import { SummaryView } from '@/components/staff/SummaryView';
import { Sheet } from '@/components/Sheet';
import { useDemo } from '@/lib/demoMode';
import { NOT_SAVING_NOTICE, createIncidentStore, type IncidentStore } from '@/lib/incidents/store';

let shared: IncidentStore | undefined;
/** One store for the whole visit, so records kept only in memory survive moving between pages. */
function sharedStore(): IncidentStore {
  shared ??= createIncidentStore();
  return shared;
}

function Notices() {
  const { store, message, problem, unreadable } = useStaff();
  const demo = useDemo();
  return (
    <>
      <section aria-label="Demo notice" className="mb-4 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 print:hidden">
        <p className="font-bold">
          {demo ? '' : 'Records stay only in this browser. '}This is a demo. Do not enter real resident records.
        </p>
      </section>
      {store.kind === 'memory' && !demo ? (
        <p role="status" className="mb-4 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 font-bold print:hidden">
          {NOT_SAVING_NOTICE}
        </p>
      ) : null}
      {unreadable > 0 ? (
        <p className="mb-4 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 font-bold print:hidden">
          {unreadable === 1
            ? '1 saved report could not be read. It has been kept.'
            : `${unreadable} saved reports could not be read. They have been kept.`}
        </p>
      ) : null}
      <div role="status" className="print:hidden">
        {message ? <p className="mb-4 font-bold">{message}</p> : null}
      </div>
      <div role="alert" className="print:hidden">
        {problem ? <p className="mb-4 font-bold text-urgent">{problem}</p> : null}
      </div>
    </>
  );
}

export default function Staff({ store }: { store?: IncidentStore }) {
  return (
    <Sheet wide>
      <StaffProvider store={store ?? sharedStore()}>
        <Notices />
        <Routes>
          <Route index element={<IncidentList />} />
          <Route path="new" element={<NewIncident />} />
          <Route path="summary" element={<SummaryView />} />
          <Route path=":id" element={<IncidentDetail />} />
        </Routes>
      </StaffProvider>
    </Sheet>
  );
}
