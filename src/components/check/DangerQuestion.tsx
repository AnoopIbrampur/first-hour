import { forwardRef } from 'react';
import { Button } from '@/components/Button';
import { PhoneIcon } from './icons';
import type { DangerAnswer } from './Emergency';

const ROW = 'min-h-14! w-full';

/** The first screen of a check. One tap per answer. */
export const DangerQuestion = forwardRef<HTMLHeadingElement, { onAnswer: (a: DangerAnswer) => void }>(
  function DangerQuestion({ onAnswer }, headingRef) {
    return (
      <section aria-labelledby="danger-question" className="space-y-6">
        <div className="space-y-3">
          <h2 id="danger-question" ref={headingRef} tabIndex={-1} className="focus:outline-none">
            Is anyone in danger right now?
          </h2>
          <p className="max-w-none">
            This includes threats, a stranger who will not leave, someone being hurt, or someone who might hurt
            themselves.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button variant="secondary" className={ROW} onClick={() => onAnswer('yes')}>
            Yes
          </Button>
          <Button variant="secondary" className={ROW} onClick={() => onAnswer('unsure')}>
            I am not sure
          </Button>
          <Button className={ROW} onClick={() => onAnswer('no')}>
            No, go to the check
          </Button>
        </div>
      </section>
    );
  },
);

/** The 911 panel for "Yes" and "I am not sure". Same look as the one in the recovery questions. */
export const DangerPanel = forwardRef<
  HTMLHeadingElement,
  { answer: 'yes' | 'unsure'; onContinue: () => void; onBack: () => void }
>(function DangerPanel({ answer, onContinue, onBack }, headingRef) {
  return (
    <section aria-labelledby="danger-panel" className="space-y-6">
      <div className="flex gap-4 rounded-sheet border-l-4 border-urgent bg-urgent-tint p-4 text-urgent">
        <PhoneIcon />
        <div className="flex flex-col items-start gap-3 text-ink">
          <h2
            id="danger-panel"
            ref={headingRef}
            tabIndex={-1}
            className="m-0 text-2xl font-bold text-urgent focus:outline-none"
          >
            {answer === 'yes' ? 'Call 911 now.' : 'If you think someone could be hurt, call 911.'}
          </h2>
          <a
            href="tel:911"
            className="inline-flex min-h-12 items-center rounded-sheet bg-urgent px-6 text-xl font-bold text-white no-underline"
          >
            Call 911
          </a>
          <p>Come back to this page when everyone is safe.</p>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button variant="secondary" onClick={onContinue}>
          Continue to the check
        </Button>
        <Button variant="quiet" onClick={onBack}>
          Back
        </Button>
      </div>
    </section>
  );
});
