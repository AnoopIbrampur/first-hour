import { PhoneIcon } from './icons';

/** A 911 link with a 48 pixel target. */
export function Call911({ label = 'call 911' }: { label?: string }) {
  return (
    <a
      href="tel:911"
      className="inline-flex min-h-12 items-center font-bold text-action underline underline-offset-4"
    >
      {label}
    </a>
  );
}

/** The one line about danger. Results and the "something went wrong" message use the same one. */
export function DangerLine() {
  return (
    <p className="flex max-w-none items-center gap-3 text-xl text-ink">
      <span className="text-urgent">
        <PhoneIcon />
      </span>
      <span>
        If someone is threatening or hurting you, will not leave, or might hurt themselves, <span className="whitespace-nowrap"><Call911 />.</span>
      </span>
    </p>
  );
}

/** What the person answered before the check. "no" and no answer look the same: today's page. */
export type DangerAnswer = 'yes' | 'unsure' | 'no';

/** The strong line under the result box, and on the failure message, after "Yes" or "I am not sure". */
export function DangerNotice({ answer }: { answer: 'yes' | 'unsure' }) {
  return (
    <p
      data-testid="danger-notice"
      className="flex max-w-none items-center gap-3 rounded-sheet border-l-4 border-urgent bg-urgent-tint p-4 text-xl font-bold text-ink"
    >
      <span className="text-urgent">
        <PhoneIcon />
      </span>
      <span>
        {answer === 'yes' ? (
          <>
            You said someone is in danger. <Call911 label="Call 911" /> first.
          </>
        ) : (
          <>
            You were not sure if someone is in danger. If you think someone could be hurt, <Call911 />.
          </>
        )}
      </span>
    </p>
  );
}
