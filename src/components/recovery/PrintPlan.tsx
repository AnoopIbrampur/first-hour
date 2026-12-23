import { config } from '@/config';
import type { RecoveryPlan } from '@/lib/recovery/plan';
import { hostOf } from './format';
import { printPoints } from './printPoints';

/** Agency and website, once each, such as "FTC (consumer.ftc.gov, reportfraud.ftc.gov)". */
function sourceList(plan: RecoveryPlan): string {
  const byAgency = new Map<string, string[]>();
  for (const step of plan.steps) {
    for (const s of step.sources) {
      const hosts = byAgency.get(s.agency) ?? [];
      const host = hostOf(s.sourceUrl);
      if (!hosts.includes(host)) hosts.push(host);
      byAgency.set(s.agency, hosts);
    }
  }
  return [...byAgency].map(([agency, hosts]) => `${agency} (${hosts.join(', ')})`).join('; ');
}

/**
 * The paper version. It is hidden on screen and hides the screen version when printing.
 * Short on purpose: action, key points, phone numbers and short sources. No reasons or scripts.
 */
export function PrintPlan({ plan, doneIds }: { plan: RecoveryPlan; doneIds: ReadonlySet<string> }) {
  const points = printPoints(plan);
  const sources = sourceList(plan);
  return (
    <div className="print-sheet hidden print:block" aria-hidden="true" data-testid="print-plan">
      <p className="print-title">{config.appName}: what to do now</p>
      {plan.groups.map((group) => (
        <div key={group.phase} className="print-group">
          <p className="print-phase">{group.label}</p>
          {group.steps.map((step) => {
            const phones = step.contacts.filter((c) => c.phone);
            return (
              <div key={step.id} className="print-step">
                <span className="print-box">{doneIds.has(step.id) ? '✓' : ''}</span>
                <div>
                  <p className="print-action">
                    {plan.steps.indexOf(step) + 1}. {step.action}
                  </p>
                  {(points.get(step.id) ?? []).length > 0 ? (
                    <ul className="print-points">
                      {(points.get(step.id) ?? []).map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  ) : null}
                  {phones.length > 0 ? (
                    <p className="print-phones">
                      {phones.map((c, i) => (
                        <span key={c.label}>
                          {i > 0 ? '  ·  ' : ''}
                          {c.label}: {c.phone}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ))}
      <p className="print-source">Sources: {sources}.</p>
      <p className="print-foot">Acting quickly can help. No one can promise money will come back.</p>
      <p className="print-foot">{config.demoNotice}</p>
    </div>
  );
}
