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
