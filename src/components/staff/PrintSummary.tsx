import { config } from '@/config';
import { DEMO } from '@/content/demo';
import { useDemo } from '@/lib/demoMode';
import { SAMPLE_NOTE, leftOutNote, type MonthSummary } from '@/lib/incidents/summary';
import { formatMonth } from '@/lib/incidents/types';
import { summaryTables } from './SummaryTables';

/** The paper version. Hidden on screen. It hides the screen version when printing. */
export function PrintSummary({ summary }: { summary: MonthSummary }) {
  const demo = useDemo();
  return (
    <div className="print-sheet hidden print:block" aria-hidden="true" data-testid="print-summary">
      {demo ? <p className="print-mark">{DEMO.printMark}</p> : null}
      <p className="print-title">
        {config.appName}: incident summary, {formatMonth(summary.month)}
      </p>
      <p className="print-foot">
        {summary.total} {summary.total === 1 ? 'report' : 'reports'}.
        {summary.includesSample ? ` ${SAMPLE_NOTE}: ${summary.sampleCount} of ${summary.total} are sample.` : ''}
        {summary.leftOutSamples > 0 ? ` ${leftOutNote(summary.leftOutSamples)}` : ''}
      </p>
      <div className="print-columns">
        {summaryTables(summary).map((t) => (
          <div key={t.title} className="print-group">
            <p className="print-phase">{t.title}</p>
            <table className="print-table">
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r.label}>
                    <td>{r.label}</td>
                    <td>{r.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <p className="print-foot">{demo ? '' : 'Records stay only in this browser. '}This is a demo.</p>
      <p className="print-foot">{config.demoNotice}</p>
    </div>
  );
}
