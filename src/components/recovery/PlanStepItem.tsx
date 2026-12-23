import { CALL_SCRIPTS } from '@/content/recovery';
import type { PlanStep } from '@/lib/recovery/plan';
import { CheckIcon, PhoneIcon } from './icons';
import { telHref } from './format';
import { ScriptView } from './ScriptView';
import { SourceLine } from './SourceLine';

const linkButton =
  'inline-flex min-h-12 items-center gap-2 rounded-sheet border-2 border-action bg-sheet px-4 py-2 text-xl font-bold text-action no-underline hover:bg-action-tint';

export function PlanStepItem({
  step,
  done,
  changed,
  onToggle,
}: {
  step: PlanStep;
  done: boolean;
  /** The step was ticked, then its details changed. */
  changed: boolean;
  onToggle: (done: boolean) => void;
}) {
  const urgent = step.id === 'call-911';
  const script = step.scriptId ? CALL_SCRIPTS[step.scriptId] : undefined;
  const border = urgent ? 'border-urgent' : done ? 'border-done' : 'border-transparent';

  return (
    <li
      data-step={step.id}
      data-done={done || undefined}
      data-changed={changed || undefined}
      className="pl-2 marker:text-[1.375rem] marker:font-bold [&:not(:first-child)]:mt-5 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-rule [&:not(:first-child)]:pt-5"
    >
      <div className={`flex flex-col gap-3 border-l-4 py-1 pl-4 ${border} ${urgent ? 'bg-urgent-tint pr-3' : ''}`}>
        <h3 className={`-mb-1 text-[1.375rem] font-bold leading-snug ${urgent ? 'text-urgent' : ''}`}>{step.action}</h3>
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

        {changed ? (
          <p className="rounded-sheet border-l-4 border-caution bg-caution-tint px-3 py-2 font-bold">
            New details added. Read this step again, then tick it when done.
          </p>
        ) : null}

        <SourceLine sources={step.sources} />

        <label className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-sheet bg-page px-3 text-xl">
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
