import { formatChecked } from '@/components/recovery/format';
import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { config } from '@/config';
import { COMMUNITIES as t } from '@/content/communities';
import { DEMO } from '@/content/demo';

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`c-${heading.replace(/\W+/g, '-').toLowerCase()}`} className="mt-10 first:mt-0">
      <h2 id={`c-${heading.replace(/\W+/g, '-').toLowerCase()}`} className="mb-3">
        {heading}
      </h2>
      {children}
    </section>
  );
}

function List({ items }: { items: readonly string[] }) {
  return (
    <ul className="m-0 flex list-disc flex-col gap-3 pl-6">
      {items.map((item) => (
        <li key={item} className="max-w-[65ch] pl-1">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function Communities() {
  const { stat } = t.problem;
  const mailto = `mailto:${config.contactEmail}?subject=${encodeURIComponent(`${config.appName} pilot`)}`;
  return (
    <Sheet>
      <PageHeading>{t.title}</PageHeading>
      <p className="mb-6 text-ink-soft">{t.intro}</p>
      <div className="mb-10 flex">
        <Button to="/demo" variant="secondary">
          {DEMO.communitiesLink}
        </Button>
      </div>

      <Section heading={t.problem.heading}>
        {t.problem.paragraphs.map((p) => (
          <p key={p} className="mb-4">
            {p}
          </p>
        ))}
        <figure className="m-0 rounded-sheet border-l-4 border-action bg-action-tint p-4">
          <p className="font-bold">{stat.text}</p>
          <figcaption className="mt-2 text-lg">
            Source:{' '}
            <a
              href={stat.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="font-bold text-action underline"
            >
              {stat.sourceTitle}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            . Checked {formatChecked(stat.checkedOn)}.
          </figcaption>
        </figure>
      </Section>

      <Section heading={t.how.heading}>
        <List items={t.how.items} />
        <div className="mt-6 flex">
          <Button to="/front-desk" variant="secondary">
            See the front-desk sheet
          </Button>
        </div>
      </Section>

      <Section heading={t.does.heading}>
        <List items={t.does.items} />
      </Section>

      <Section heading={t.doesNot.heading}>
        <List items={t.doesNot.items} />
      </Section>

      <Section heading={t.contact.heading}>
        <p className="mb-5">{t.contact.paragraph}</p>
        <a
          href={mailto}
          className="inline-flex min-h-14 items-center justify-center rounded-sheet bg-action px-6 text-xl font-bold text-white no-underline transition-colors hover:bg-ink"
        >
          {t.contact.button}
        </a>
      </Section>
    </Sheet>
  );
}
