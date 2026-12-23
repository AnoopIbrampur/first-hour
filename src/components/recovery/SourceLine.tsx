import type { Source } from '@/content/recovery';
import { formatChecked } from './format';

/**
 * One line of sources for a step: each agency is a link, then the oldest checked date.
 * When two pages come from one agency, each link also shows its page title.
 */
export function SourceLine({ sources }: { sources: readonly Source[] }) {
  const agencies = sources.map((s) => s.agency);
  const repeated = new Set(agencies).size !== agencies.length;
  const oldest = sources.reduce((min, s) => (s.checkedOn < min ? s.checkedOn : min), sources[0]?.checkedOn ?? '');
  return (
    <p className="text-lg text-ink-soft">
      {sources.length === 1 ? 'Source: ' : 'Sources: '}
      {sources.map((s, i) => (
        <span key={s.sourceUrl}>
          {i > 0 ? (repeated ? '; ' : ', ') : null}
          <a
            href={s.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`${s.agency}: ${s.title} (opens a new tab)`}
            className="text-action underline underline-offset-4"
          >
            {repeated ? `${s.agency}: ${s.title}` : s.agency}
          </a>
        </span>
      ))}
      . Checked {formatChecked(oldest)}.
    </p>
  );
}
