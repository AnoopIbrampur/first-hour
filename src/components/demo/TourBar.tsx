import { useState } from 'react';
import { DEMO } from '@/content/demo';

/** How wide the page below is, so the bar and the buttons line up with its sheet. */
export const STOP_WIDTH = { narrow: 'max-w-[47.5rem]', wide: 'max-w-[65rem]' } as const;

/** Above each page of the tour. It looks different from the page, and it is never printed. */
export function TourBar({ index, wide }: { index: number; wide: boolean }) {
  const stop = DEMO.stops[index]!;
  // Open on a wide screen. On a phone it starts closed, so the page's own heading is in view.
  const [open, setOpen] = useState(() => typeof window === 'undefined' || window.matchMedia('(min-width: 640px)').matches);
  return (
    <section
      aria-label="Tour"
      className={`mx-auto mb-4 w-full ${wide ? STOP_WIDTH.wide : STOP_WIDTH.narrow} rounded-sheet border-l-4 border-action bg-action-tint p-4 print:hidden`}
    >
      <p className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="inline-flex rounded-sheet border-2 border-action bg-sheet px-2 text-lg font-bold text-action">
          {DEMO.badge}
        </span>
        <span className="font-bold">
          Stop {index + 1} of {DEMO.stops.length}: {stop.title}
        </span>
      </p>
      <p className="mb-1">{stop.story}</p>
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="mb-3">
        <summary className="cursor-pointer py-2.5 font-bold text-action">{DEMO.tryHeading}</summary>
        <ul className="m-0 list-disc space-y-1 pl-6">
          {stop.tryThis.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
      <p className="text-lg text-ink-soft">{DEMO.exampleNote}</p>
      {index === 0 ? <p className="mt-2 text-lg text-ink-soft">{DEMO.realContacts}</p> : null}
    </section>
  );
}
