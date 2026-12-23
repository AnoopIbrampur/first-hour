import { useState } from 'react';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { SAMPLE_NOTE, csvFileName, toCsv } from '@/lib/incidents/csv';
import { currentMonth, monthsWithData, summarize } from '@/lib/incidents/summary';
import { formatMonth } from '@/lib/incidents/types';
import { PrintSummary } from './PrintSummary';
import { summaryTables } from './SummaryTables';
import { useStaff } from './StaffContext';

function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SummaryView() {
  const { incidents, loaded, loadError, today, say } = useStaff();
  const [month, setMonth] = useState(currentMonth(today));
  const months = monthsWithData(incidents, today);
  const shown = months.includes(month) ? month : currentMonth(today);
  const summary = summarize(incidents, shown);

  if (loadError) {
    return (
      <div>
        <PageHeading>Monthly summary</PageHeading>
        <p className="mb-4">The saved records could not be read, so there is nothing to total.</p>
        <Button to="/staff" variant="secondary">Back to the list</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="print:hidden">
        <PageHeading>Monthly summary</PageHeading>
        <div className="mb-6">
          <label htmlFor="month" className="mb-1 block font-bold">
            Month
          </label>
          <select
            id="month"
            value={shown}
            onChange={(e) => setMonth(e.target.value)}
            className="min-h-12 w-full rounded-sheet border-2 border-edge bg-sheet px-3 py-2 text-xl sm:max-w-xs"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m)}
              </option>
            ))}
          </select>
        </div>

        {!loaded ? (
          <p>Loading…</p>
        ) : (
          <>
            <p className="mb-2 text-xl font-bold" aria-live="polite">
              {summary.total} {summary.total === 1 ? 'report' : 'reports'} in {formatMonth(shown)}
            </p>
            {summary.includesSample ? (
              <p className="mb-6 font-bold text-caution">
                {SAMPLE_NOTE}: {summary.sampleCount} of {summary.total} {summary.total === 1 ? 'report is' : 'reports are'}{' '}
                sample.
              </p>
            ) : null}
            <div className="space-y-8">
              {summaryTables(summary).map((t) => (
                <section key={t.title} aria-labelledby={`sum-${t.title}`}>
                  <h2 id={`sum-${t.title}`} className="mb-2 text-2xl">
                    {t.title}
                  </h2>
                  <table className="w-full max-w-xl border-collapse text-left text-lg">
                    <thead>
                      <tr className="border-b-2 border-ink">
                        <th scope="col" className="py-2 pr-3">{t.head}</th>
                        <th scope="col" className="py-2 text-right">Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r) => (
                        <tr key={r.label} className="border-b border-rule">
                          <th scope="row" className="py-2 pr-3 font-normal">{r.label}</th>
                          <td className="py-2 text-right">{r.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}
            </div>
            <div className="mt-8 flex flex-col items-start gap-3 border-t border-rule pt-6 sm:flex-row sm:flex-wrap">
              <Button onClick={() => window.print()}>Print this summary</Button>
              <Button
                variant="secondary"
                disabled={summary.total === 0}
                onClick={() => {
                  download(toCsv(incidents, shown), csvFileName(shown));
                  say(`Saved ${csvFileName(shown)}.`);
                }}
              >
                Export CSV
              </Button>
              <Button to="/staff" variant="quiet">
                Back to the list
              </Button>
            </div>
          </>
        )}
      </div>
      <PrintSummary summary={summary} />
    </div>
  );
}
