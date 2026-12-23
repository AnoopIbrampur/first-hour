import { forwardRef, type ReactNode } from 'react';
import type { CheckResult, Limit, LinkFinding, Reason, RiskLevel } from '@/lib/detector';
import { Button } from '@/components/Button';
import { usePaths } from '@/lib/demoMode';
import { CarefulIcon, HighRiskIcon, InfoCircleIcon } from './icons';
import { Call911, DangerLine, DangerNotice, type DangerAnswer } from './Emergency';

interface Look {
  title: string;
  box: string;
  text: string;
  icon: ReactNode;
}

const LOOK: Record<RiskLevel, Look> = {
  high: {
    title: 'High risk',
    box: 'border-urgent bg-urgent-tint',
    text: 'text-urgent',
    icon: <HighRiskIcon />,
  },
  careful: {
    title: 'Be careful',
    box: 'border-caution bg-caution-tint',
    text: 'text-caution',
    icon: <CarefulIcon />,
  },
  none_found: {
    title: 'No warning signs found',
    box: 'border-ink bg-page',
    text: 'text-ink',
    icon: <InfoCircleIcon />,
  },
};

const CANNOT_JUDGE: Look = {
  title: 'We could not judge this',
  box: 'border-ink bg-page',
  text: 'text-ink',
  icon: <InfoCircleIcon />,
};

const LIMIT_TEXT: Partial<Record<Limit, string>> = {
  too_short: 'This is short, so there was little to look at.',
  too_long: 'This is very long, so we may have missed something in it.',
  not_english: 'Part of this may not be in English. We can only read English, so we may have missed something.',
};

interface Props {
  result: CheckResult;
  onEdit: () => void;
  onReset: () => void;
  /** What was answered before the check. */
  danger?: DangerAnswer | null;
}

export const ResultView = forwardRef<HTMLHeadingElement, Props>(function ResultView(
  { result, onEdit, onReset, danger },
  headingRef,
) {
  const paths = usePaths();
  const judged = result.status === 'judged';
  const look = judged ? LOOK[result.level] : CANNOT_JUDGE;
  const nextStep = judged ? result.nextStep : result.message;
  // Seen once: if the next step already names 911, its 911 becomes the link instead.
  const alreadyNamed = nextStep.includes('I already clicked');
  const names911 = /\b911\b/.test(nextStep);
  // The same link written twice in the message is listed once.
  const links = result.links.filter((l, i) => result.links.findIndex((o) => o.raw === l.raw) === i);
  const limits = judged ? result.limits.map((l) => LIMIT_TEXT[l]).filter((t): t is string => !!t) : [];

  return (
    <section aria-labelledby="result-heading" className="space-y-8">
      <div className="space-y-4">
        <div className={`flex items-center gap-3 rounded-sheet border-l-4 p-4 ${look.box} ${look.text}`}>
          {look.icon}
          <h2 id="result-heading" ref={headingRef} tabIndex={-1} className="text-[1.875rem] focus:outline-none">
            {look.title}
          </h2>
        </div>
        {danger === 'yes' || danger === 'unsure' ? (
          <DangerNotice answer={danger} />
        ) : names911 ? null : (
          <DangerLine />
        )}
        {!judged || result.level === 'none_found' ? (
          <p className="max-w-none" data-testid="danger-limit">
            This tool looks for signs of a scam. It cannot tell whether someone is in danger.
          </p>
        ) : null}
        <p className="max-w-none text-2xl font-bold">
          {names911
            ? nextStep.split(/(\b911\b)/).map((part, i) => (part === '911' ? <Call911 key={i} label="911" /> : part))
            : nextStep}
        </p>
        {alreadyNamed ? null : (
          <p className="max-w-none">
            If you already shared something or paid, choose “I already clicked, replied or paid” below.
          </p>
        )}
      </div>

      {result.reasons.length > 0 ? <Reasons reasons={result.reasons} links={links} judged={judged} /> : null}

      <div>
        <h3 className="mb-3">How to check for yourself</h3>
        <ul className="m-0 list-disc space-y-2 pl-6">
          {result.verify.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </div>

      {links.length > 0 ? <Links links={links} /> : null}

      <div className="space-y-2 border-t border-rule pt-6 text-ink-soft">
        {limits.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <p>This tool looks for known warning signs. It can miss things.</p>
      </div>

      <div className="space-y-4">
        <Button to={paths('/recover')} className="h-auto w-full py-3 text-center leading-snug sm:w-auto">
          I already clicked, replied or paid
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="secondary" onClick={onReset}>
            Check something else
          </Button>
          <Button variant="quiet" onClick={onEdit}>
            Change what I wrote
          </Button>
        </div>
      </div>
    </section>
  );
});

function Reasons({ reasons, links, judged }: { reasons: Reason[]; links: LinkFinding[]; judged: boolean }) {
  return (
    <div>
      <h3 className="mb-3">{judged ? 'Why we say this' : 'What we noticed'}</h3>
      <ul className="m-0 list-none space-y-5 p-0">
        {reasons.slice(0, 4).map((r) => (
          <li key={`${r.group}-${r.start}-${r.title}`} className="border-l-4 border-rule pl-4">
            <h4 className="text-xl font-bold">{r.title}</h4>
            <p className="mt-1">{r.explanation}</p>
            <blockquote className="m-0 mt-2 break-words text-ink-soft [overflow-wrap:anywhere]">
              <q>{r.quote}</q>
            </blockquote>
            {linkToShow(r, links) ? (
              <p className="mt-1 max-w-none text-ink-soft [overflow-wrap:anywhere]">
                The link: {linkToShow(r, links)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Links({ links }: { links: LinkFinding[] }) {
  return (
    <div>
      <h3 className="mb-1">Links in the message</h3>
      <p className="mb-3 text-ink-soft">These are shown as text on purpose. Do not open them.</p>
      <ul className="m-0 list-none space-y-4 p-0">
        {links.map((l) => (
          <li key={l.raw}>
            <p className="max-w-none font-bold [overflow-wrap:anywhere]">{l.raw}</p>
            {l.notes.map((n) => (
              <p key={n} className="max-w-none">
                {n}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A link reason quotes a brand name. If the link is not itself the quote, show the one link too. */
function linkToShow(reason: Reason, links: LinkFinding[]): string | null {
  if (reason.group !== 'link' || links.length !== 1) return null;
  if (links.some((l) => reason.quote.includes(l.raw))) return null;
  return links[0]?.raw ?? null;
}
