import { config } from '@/config';
import type { RecoveryPlan } from './plan';

/** Plain text of the whole plan, for the copy button. */
export function planToText(plan: RecoveryPlan, doneIds: ReadonlySet<string>, mark?: string): string {
  const lines: string[] = mark ? [mark, ''] : [];
  lines.push(`${config.appName}: recovery plan`, '');
  let n = 0;
  for (const group of plan.groups) {
    lines.push(group.label.toUpperCase());
    for (const step of group.steps) {
      n++;
      lines.push(`${n}. [${doneIds.has(step.id) ? 'x' : ' '}] ${step.action}`);
      lines.push(`   ${step.reason}`);
      for (const point of step.points) lines.push(`   - ${point}`);
      for (const c of step.contacts) {
        const detail = [c.phone, c.url].filter(Boolean).join(' ');
        lines.push(`   ${c.label}${detail ? `: ${detail}` : ''}`);
      }
      for (const s of step.sources) lines.push(`   Source: ${s.title} (${s.agency}) ${s.sourceUrl}`);
    }
    lines.push('');
  }
  lines.push(config.demoNotice);
  return lines.join('\n');
}
