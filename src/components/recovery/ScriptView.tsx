import { useState } from 'react';
import type { CallScript } from '@/content/recovery';

/** Shows each ____ as a line to fill in. Screen readers hear "blank". */
function WithBlanks({ text }: { text: string }) {
  const parts = text.split(/(_{2,})/);
  return (
    <>
      {parts.map((part, i) =>
        /^_{2,}$/.test(part) ? (
          <span key={i}>
            <span aria-hidden="true" className="inline-block w-20 border-b-2 border-ink align-baseline">
              &nbsp;
            </span>
            <span className="sr-only">blank</span>
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function ScriptView({ script }: { script: CallScript }) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-sheet border-2 border-action">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 py-2 text-xl font-bold text-action">
        {open ? 'Hide what to say' : 'Show what to say'}
      </summary>
      <div className="space-y-4 border-t-2 border-rule p-4">
        <h4 className="text-xl font-bold">{script.title}</h4>
        <p>
          <strong>Find the number: </strong>
          {script.findNumber}
        </p>
        <div className="space-y-3 text-[1.375rem] leading-relaxed">
          {script.lines.map((line, i) => (
            <p key={i}>
              <WithBlanks text={line} />
            </p>
          ))}
        </div>
        <div>
          <p className="font-bold">Before you hang up, ask:</p>
          <ul className="m-0 mt-2 list-disc space-y-1 pl-6">
            {script.askBeforeHangingUp.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}
