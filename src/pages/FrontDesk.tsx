import { Fragment } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/Button';
import { PageHeading } from '@/components/PageHeading';
import { usePaths } from '@/lib/demoMode';
import { QrCode } from '@/components/QrCode';
import { Sheet } from '@/components/Sheet';
import { config } from '@/config';
import { FRONT_DESK as t } from '@/content/frontDesk';
import type { Phase } from '@/content/recovery';
import { planUrl, reportLines, sourceLine, typedAddress, type DeskContactText, type DeskReportText } from '@/lib/frontDesk';
import { PHASE_LABELS } from '@/lib/recovery/plan';

/** A web address may break only after a slash. A phone number never breaks. */
function Contact({ item }: { item: DeskContactText }) {
  if (item.kind === 'phone') return <span className="desk-nowrap">{item.text}</span>;
  return (
    <span>
      {item.text.split(/(?<=\/)/).flatMap((part, k) => (k === 0 ? [part] : [<wbr key={k} />, part]))}
    </span>
  );
}

/** The report contacts: a label, then the address and number beside it. Lives inside the last step. */
function Reports({ reports }: { reports: DeskReportText[] }) {
  return (
    <ul className="desk-reports">
      {reports.map((r) => (
        <li key={r.label} className="desk-report">
          <span className="desk-report-label">{r.label}</span>
          <span className="desk-report-body">
            <span className="desk-report-items">
              {r.items.map((item) => (
                <Fragment key={item.text}>
                  <Contact item={item} />{' '}
                </Fragment>
              ))}
            </span>
            {r.note ? <span className="desk-report-note">{r.note}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The typed address may break only after a slash. What follows the last slash stays whole. */
function Address({ text }: { text: string }) {
  const cut = text.lastIndexOf('/') + 1;
  return (
    <>
      {text.slice(0, cut)}
      <wbr />
      <span className="desk-nowrap">{text.slice(cut)}</span>
    </>
  );
}

export default function FrontDesk() {
  const paths = usePaths();
  // Group the steps by phase, keeping order. Numbers run on through the groups.
  const groups: { phase: Phase; first: number; steps: (typeof t.steps)[number][] }[] = [];
  t.steps.forEach((step, i) => {
    const last = groups[groups.length - 1];
    if (last && last.phase === step.phase) last.steps.push(step);
    else groups.push({ phase: step.phase, first: i + 1, steps: [step] });
  });
  const reports = reportLines();
  const address = typedAddress();

  return (
    <Sheet wide>
      <div className="print:hidden">
        <PageHeading>{t.title}</PageHeading>
        <p className="mb-6 text-ink-soft">{t.intro}</p>
        <div className="mb-8 flex">
          <Button onClick={() => window.print()}>{t.printButton}</Button>
        </div>
      </div>

      <div className="print-sheet desk-sheet" data-testid="desk-sheet">
        <h2 className="desk-title">{t.sheetTitle}</h2>
        <p className="desk-intro">{t.sheetIntro}</p>

        {groups.map((g) => (
          <section key={g.phase} className="desk-group" aria-label={PHASE_LABELS[g.phase]}>
            <h3 className="desk-phase">{PHASE_LABELS[g.phase]}</h3>
            <ol className="desk-steps" start={g.first}>
              {g.steps.map((s) => (
                <li key={s.from.join('+')} className={`desk-step${s.from[0] === 'call-911' ? ' desk-urgent' : ''}`}>
                  <p className="desk-action">{s.action}</p>
                  <p className="desk-detail">{s.detail}</p>
                  {s === t.steps[t.steps.length - 1] ? <Reports reports={reports} /> : null}
                </li>
              ))}
            </ol>
          </section>
        ))}

        <div className="desk-bottom">
          <section className="desk-block desk-area-plan" aria-labelledby="desk-plan-h">
            <h3 id="desk-plan-h" className="desk-block-title">
              {t.plan.heading}
            </h3>
            <div className="desk-plan">
              <QrCode value={planUrl()} label={t.plan.codeLabel} className="desk-qr" />
              <p className="desk-scan">{t.plan.text}</p>
              <p className="desk-covers">{t.plan.covers}</p>
              <p className="desk-typeit">{t.plan.typeIt}</p>
              <p className="desk-address">
                <Address text={address} />
              </p>
              <p className="desk-screen-link print:hidden">
                <Link to={paths('/recover')} state={{ fromEntry: true }}>
                  Open the plan here
                </Link>
              </p>
            </div>
          </section>

          <section className="desk-block desk-area-contacts" aria-labelledby="desk-contacts-h">
            <h3 id="desk-contacts-h" className="desk-block-title">
              {t.contacts.heading}
            </h3>
            <ul className="desk-lines">
              {t.contacts.lines.map((line) => (
                <li key={line} className="desk-line">
                  <span className="desk-line-label">{line}</span>
                </li>
              ))}
            </ul>
            <p className="desk-note">{t.contacts.note}</p>
          </section>

          <p className="desk-limits">{t.limits}</p>
          <div className="desk-foot">
            <p className="desk-small">
              {config.appName}. {config.demoNotice}
            </p>
            <p className="desk-small">{sourceLine()}</p>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
