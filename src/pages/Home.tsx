import { Link } from 'react-router';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { config } from '@/config';
import { DEMO } from '@/content/demo';

const choiceClass =
  'block rounded-sheet border-2 p-5 no-underline transition-colors sm:p-6';

export function Home() {
  return (
    <Sheet>
      <PageHeading>What do you need help with?</PageHeading>
      <p className="mb-8 text-ink-soft">{config.privacyNotice}</p>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        <li>
          <Link
            to="/recover"
            state={{ fromEntry: true }}
            className={`${choiceClass} border-action bg-action text-white hover:bg-ink`}
          >
            <span className="block text-[1.5rem] font-bold">Something already happened</span>
            <span className="mt-1 block">
              You clicked, shared a code, gave access, or sent money. Get the steps for the first hour.
            </span>
          </Link>
        </li>
        <li>
          <Link
            to="/check"
            className={`${choiceClass} border-action bg-sheet text-ink hover:bg-action-tint`}
          >
            <span className="block text-[1.5rem] font-bold text-action">Check something suspicious</span>
            <span className="mt-1 block">
              Look at a message or call you are not sure about before you reply.
            </span>
          </Link>
        </li>
      </ul>
      <p className="mt-6">
        <Link
          to="/demo"
          className="inline-flex min-h-12 items-center text-lg text-action underline underline-offset-4"
        >
          {DEMO.homeLink}
        </Link>
      </p>
    </Sheet>
  );
}
