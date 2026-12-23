import { useMemo, useState } from 'react';
import type { Answers } from '@/content/recovery';
import { Button } from '@/components/Button';
import { DEMO } from '@/content/demo';
import { useDemo } from '@/lib/demoMode';
import { describeMasked } from '@/lib/privacy/mask';
import { buildReportDraft } from '@/lib/recovery/reportDraft';
import type { ReportFacts } from '@/lib/recovery/reportDraft';
import { InfoIcon } from './icons';
import { useCopy } from './useCopy';

interface Field {
  key: keyof ReportFacts;
  label: string;
  multiline?: boolean;
  moneyOnly?: boolean;
}

const FIELDS: Field[] = [
  { key: 'whatHappened', label: 'What happened, in a few sentences', multiline: true },
  { key: 'whenHappened', label: 'When it happened (date and time, if you know)' },
  { key: 'howContacted', label: 'How they contacted you (call, text, email, or website)' },
  { key: 'scammerName', label: 'Name or company they used' },
  { key: 'scammerContact', label: 'Their phone number, email, website, or username' },
  { key: 'amount', label: 'Amount of money lost', moneyOnly: true },
  { key: 'paymentDetails', label: 'Payment details: date, company, and last 4 digits only', moneyOnly: true },
  { key: 'moneyWentTo', label: 'Where the money went', moneyOnly: true },
];

const inputClass = 'block w-full rounded-sheet border-2 border-edge bg-sheet px-3 py-2 text-xl';

export function ReportDraftSection({
  answers,
  facts,
  onFacts,
}: {
  answers: Answers;
  facts: Partial<ReportFacts>;
  onFacts: (facts: Partial<ReportFacts>) => void;
}) {
  const demo = useDemo();
  const [open, setOpen] = useState(false);
  const { message, copy } = useCopy();
  const draft = useMemo(() => buildReportDraft(answers, facts), [answers, facts]);
  const sentMoney = answers.events.includes('sent_money');
  const masked = describeMasked(draft.masked);

  return (
    <section aria-labelledby="report-heading" className="space-y-4 border-t border-rule pt-6">
      <h2 id="report-heading">Report draft</h2>
      <p>
        The FTC and FBI report forms ask for these facts. This site sends nothing. You copy the draft and paste it into
        the official form yourself.
      </p>

      <details onToggle={(e) => setOpen(e.currentTarget.open)} className="rounded-sheet border-2 border-action">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 py-2 text-xl font-bold text-action">
          {open ? 'Hide the report questions' : 'Add facts to the report (all optional)'}
        </summary>
        <div className="space-y-4 border-t-2 border-rule p-4">
          <p className="font-bold">Do not type full card, account, or Social Security numbers, passwords, or codes.</p>
          {FIELDS.filter((f) => !f.moneyOnly || sentMoney).map((f) => {
            const id = `fact-${f.key}`;
            return (
              <div key={f.key}>
                <label htmlFor={id} className="mb-1 block font-bold">
                  {f.label}
                </label>
                {f.multiline ? (
                  <textarea
                    id={id}
                    rows={4}
                    spellCheck={false}
                    autoComplete="off"
                    value={facts[f.key] ?? ''}
                    onChange={(e) => onFacts({ ...facts, [f.key]: e.target.value })}
                    className={inputClass}
                  />
                ) : (
                  <input
                    id={id}
                    type="text"
                    spellCheck={false}
                    autoComplete="off"
                    value={facts[f.key] ?? ''}
                    onChange={(e) => onFacts({ ...facts, [f.key]: e.target.value })}
                    className={inputClass}
                  />
                )}
              </div>
            );
          })}
        </div>
      </details>

      <div role="status">
        {masked ? (
          <p className="flex gap-3 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 text-ink">
            <span className="text-caution">
              <InfoIcon />
            </span>
            <span>
              <strong>{masked}</strong> Please check the draft before you copy it. Do not add those numbers or codes
              back.
              {draft.masked.includes('account') ? (
                <>
                  {' '}
                  If the official form asks where the money went, type that account number there.
                </>
              ) : null}
            </span>
          </p>
        ) : null}
      </div>

      <div>
        <h3 className="mb-2 text-xl">Draft preview</h3>
        <pre
          aria-label="Report draft preview"
          className="m-0 whitespace-pre-wrap break-words rounded-sheet border-2 border-rule bg-page p-4 font-sans text-lg leading-relaxed"
        >
          {draft.text}
        </pre>
      </div>

      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
        <Button
          variant="secondary"
          onClick={() => copy(demo ? `${DEMO.printMark}\n\n${draft.text}` : draft.text, 'Copying did not work here. Select the draft above and copy it yourself.')}
        >
          Copy report draft
        </Button>
        <a
          href="https://reportfraud.ftc.gov/"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-12 items-center rounded-sheet px-2 text-xl font-bold text-action underline"
        >
          Open ReportFraud.ftc.gov (opens a new tab)
        </a>
        <a
          href="https://www.ic3.gov/"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-12 items-center rounded-sheet px-2 text-xl font-bold text-action underline"
        >
          Open IC3.gov (opens a new tab)
        </a>
      </div>
      <p role="status" className={`min-h-7 font-bold ${message === 'Copied' ? 'text-done' : 'text-ink'}`}>
        {message}
      </p>
    </section>
  );
}
