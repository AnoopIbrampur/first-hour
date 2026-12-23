import { Link } from 'react-router';
import { usePaths } from '@/lib/demoMode';
import type { Incident } from '@/lib/incidents/types';
import { CHANNEL_LABELS, TYPE_LABELS, formatDate } from '@/lib/incidents/types';
import { stepsText } from '@/lib/incidents/summary';
import { SampleTag, StatusText, residentText, wrapClass } from './parts';

const linkClass = 'inline-flex min-h-12 items-center font-bold text-action underline underline-offset-4';

/** A table on wide screens and stacked cards on phones. */
export function IncidentRows({ incidents }: { incidents: Incident[] }) {
  const paths = usePaths();
  return (
    <>
      <table data-testid="report-list" className="hidden w-full border-collapse text-left text-lg md:table">
        <caption className="sr-only">Reports, newest first</caption>
        <thead>
          <tr className="border-b-2 border-ink">
            <th scope="col" className="py-2 pr-3">Date</th>
            <th scope="col" className="py-2 pr-3">Type</th>
            <th scope="col" className="py-2 pr-3">How</th>
            <th scope="col" className="py-2 pr-3">Status</th>
            <th scope="col" className="py-2 pr-3">Steps done</th>
            <th scope="col" className="py-2">Label</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((i) => (
            <tr key={i.id} className="border-b border-rule align-top">
              <td className="py-1 pr-3">
                <Link to={paths(`/staff/${i.id}`)} className={linkClass}>
                  {formatDate(i.date)}
                  <span className="sr-only">, {TYPE_LABELS[i.type]}</span>
                </Link>
              </td>
              <td className="py-3 pr-3">{TYPE_LABELS[i.type]}</td>
              <td className="py-3 pr-3">{CHANNEL_LABELS[i.channel]}</td>
              <td className="py-3 pr-3"><StatusText status={i.status} /></td>
              <td className="py-3 pr-3">{stepsText(i)}</td>
              <td className={`py-3 ${wrapClass}`}>
                {residentText(i)} {i.isSample ? <SampleTag /> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul data-testid="report-list" className="m-0 list-none space-y-3 p-0 md:hidden">
        {incidents.map((i) => (
          <li key={i.id} className="min-w-0 rounded-sheet border-2 border-rule p-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link to={paths(`/staff/${i.id}`)} className={linkClass}>
                {formatDate(i.date)}
                <span className="sr-only">, {TYPE_LABELS[i.type]}</span>
              </Link>
              {i.isSample ? <SampleTag /> : null}
            </div>
            <dl className="m-0 mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
              <dt className="text-ink-soft">Type</dt>
              <dd className="m-0">{TYPE_LABELS[i.type]}</dd>
              <dt className="text-ink-soft">How</dt>
              <dd className="m-0">{CHANNEL_LABELS[i.channel]}</dd>
              <dt className="text-ink-soft">Status</dt>
              <dd className="m-0"><StatusText status={i.status} /></dd>
              <dt className="text-ink-soft">Steps done</dt>
              <dd className="m-0">{stepsText(i)}</dd>
              <dt className="text-ink-soft">Label</dt>
              <dd className={`m-0 ${wrapClass}`}>{residentText(i)}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}
