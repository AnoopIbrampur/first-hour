import { useMemo, useState } from 'react';
import type { Answers } from '@/content/recovery';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { buildPlan } from '@/lib/recovery/plan';
import { planToText } from '@/lib/recovery/planText';
import type { ReportFacts } from '@/lib/recovery/reportDraft';
import { PlanStepItem } from './PlanStepItem';
import { PrintPlan } from './PrintPlan';
import { ReportDraftSection } from './ReportDraftSection';
import { useCopy } from './useCopy';

interface Props {
  answers: Answers;
  done: string[];
  facts: Partial<ReportFacts>;
  needsConfirm: boolean;
  onToggle: (id: string, done: boolean) => void;
  onFacts: (facts: Partial<ReportFacts>) => void;
  onChange: () => void;
  onStartOver: () => void;
}

export function PlanView({ answers, done, facts, needsConfirm, onToggle, onFacts, onChange, onStartOver }: Props) {
  const plan = useMemo(() => buildPlan(answers), [answers]);
  const doneIds = useMemo(() => new Set(done), [done]);
  const { message, copy } = useCopy();
  const [confirming, setConfirming] = useState(false);

  const total = plan.steps.length;
  const doneCount = plan.steps.filter((s) => doneIds.has(s.id)).length;
  const lateLine =
    answers.when === 'earlier' || answers.when === 'this_week'
      ? 'It is still worth acting. Start at the top.'
      : 'Start at the top. Do one step at a time.';

  // The first number of each group, so numbering runs on across the groups.
  const starts = plan.groups.map((_, i) => 1 + plan.groups.slice(0, i).reduce((n, g) => n + g.steps.length, 0));

  return (
    <div>
      <div className="print:hidden">
        <PageHeading>What to do now</PageHeading>
        <div className="mb-6 space-y-2">
          <p>{lateLine}</p>
          {answers.helper !== 'self' ? (
            <p>Read each step aloud together. The person it happened to makes the choices.</p>
          ) : null}
          <p>Acting quickly can help. No one can promise money will come back.</p>
        </div>
        <p aria-live="polite" className="mb-6 text-xl font-bold">
          {doneCount} of {total} steps done
        </p>

        <div className="space-y-8">
          {plan.groups.map((group, index) => {
            const start = starts[index];
            const headingId = `phase-${group.phase}`;
            return (
              <section
                key={group.phase}
                aria-labelledby={headingId}
                className="grid gap-4 border-t border-rule pt-6 md:grid-cols-[8rem_1fr] md:gap-6"
              >
                <h2 id={headingId} className="text-2xl">
                  {group.label}
                </h2>
                <ol start={start} className="m-0 list-decimal space-y-8 pl-8">
                  {group.steps.map((step) => (
                    <PlanStepItem
                      key={step.id}
                      step={step}
                      done={doneIds.has(step.id)}
                      onToggle={(d) => onToggle(step.id, d)}
                    />
                  ))}
                </ol>
              </section>
            );
          })}
        </div>

        <div className="mt-10">
          <ReportDraftSection answers={answers} facts={facts} onFacts={onFacts} />
        </div>

        <section aria-label="Plan actions" className="mt-10 space-y-4 border-t border-rule pt-6">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
            <Button onClick={() => window.print()}>Print this plan</Button>
            <Button variant="secondary" onClick={() => copy(planToText(plan, doneIds), 'Copying did not work here. Use Print this plan instead.')}>
              Copy this plan
            </Button>
            <Button variant="secondary" onClick={onChange}>
              Change answers
            </Button>
            <Button
              variant="quiet"
              onClick={() => {
                if (needsConfirm) setConfirming(true);
                else onStartOver();
              }}
            >
              Start over
            </Button>
          </div>
          <p role="status" className={`min-h-7 font-bold ${message === 'Copied' ? 'text-done' : 'text-ink'}`}>
            {message}
          </p>
          {confirming ? (
            <div role="group" aria-label="Confirm start over" className="rounded-sheet border-l-4 border-caution bg-caution-tint p-4">
              <p className="mb-3 font-bold">This clears your answers, ticks, and report facts on this device. Start over?</p>
              <div className="flex flex-col items-start gap-3 sm:flex-row">
                <Button variant="secondary" onClick={onStartOver}>
                  Yes, start over
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)}>
                  No, keep my plan
                </Button>
              </div>
            </div>
          ) : null}
        </section>
      </div>
      <PrintPlan plan={plan} doneIds={doneIds} />
    </div>
  );
}
