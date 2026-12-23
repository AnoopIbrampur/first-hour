import { CALL_SCRIPTS } from '@/content/recovery';
import type { PlanStep } from '@/lib/recovery/plan';
import { CheckIcon, PhoneIcon } from './icons';
import { formatChecked, telHref } from './format';
import { ScriptView } from './ScriptView';

const linkButton =
  'inline-flex min-h-12 items-center gap-2 rounded-sheet border-2 border-action bg-sheet px-4 py-2 text-xl font-bold text-action no-underline hover:bg-action-tint';

export function PlanStepItem({
  step,
  done,
  onToggle,
}: {
  step: PlanStep;
  done: boolean;
  onToggle: (done: boolean) => void;
}) {
  const urgent = step.id === 'call-911';
  const script = step.scriptId ? CALL_SCRIPTS[step.scriptId] : undefined;
  const border = urgent ? 'border-urgent' : done ? 'border-done' : 'border-transparent';

  return (
    <li
      data-step={step.id}
      data-done={done || undefined}
      className="pl-2 marker:text-[1.375rem] marker:font-bold"
    >
      <div className={`space-y-3 border-l-4 py-1 pl-4 ${border} ${urgent ? 'bg-urgent-tint pr-3' : ''}`}>
        <h3 className={`text-[1.375rem] font-bold leading-snug ${urgent ? 'text-urgent' : ''}`}>{step.action}</h3>
        <p>{step.reason}</p>
        {step.points.length > 0 ? (
          <ul className="m-0 list-disc space-y-1 pl-6">
            {step.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        ) : null}

        {step.contacts.length > 0 ? (
          <ul className="m-0 flex list-none flex-col items-start gap-2 p-0">
            {step.contacts.map((c) => (
              <li key={`${c.label}${c.phone ?? ''}${c.url ?? ''}`} className="flex flex-col items-start gap-1">
                {c.phone ? (
                  <a href={telHref(c.phone)} className={linkButton}>
                    <PhoneIcon />
                    <span>
                      Call {c.label}: {c.phone}
                    </span>
                  </a>
                ) : null}
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noreferrer noopener" className={linkButton}>
                    {c.label} (opens a new tab)
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}

        {script ? <ScriptView script={script} /> : null}

        <ul className="m-0 list-none space-y-1 p-0 text-lg text-ink-soft">
          {step.sources.map((s) => (
            <li key={s.sourceUrl}>
              Source: {s.agency},{' '}
              <a
                href={s.sourceUrl}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={`${s.title} (opens a new tab)`}
              >
                {s.title}
              </a>
              . Checked {formatChecked(s.checkedOn)}
            </li>
          ))}
        </ul>

        <label className="inline-flex min-h-12 cursor-pointer items-center gap-3 pr-2 text-xl">
          <input
            type="checkbox"
            checked={done}
            onChange={(e) => onToggle(e.target.checked)}
            aria-label={`Done: ${step.action}`}
            className="size-7 accent-done"
          />
          <span className={`inline-flex items-center gap-1 font-bold ${done ? 'text-done' : ''}`}>
            {done ? <CheckIcon /> : null}
            Done
          </span>
        </label>
      </div>
    </li>
  );
}
