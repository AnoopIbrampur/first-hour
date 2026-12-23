import type { PlanStep, RecoveryPlan } from '@/lib/recovery/plan';
import { shortSources } from './format';

/** Lines that fit on one Letter or A4 page at about 12 pt with half-inch margins. */
const PAGE_LINES = 40;
const LINES_PER_POINT = 1.3;
const CHARS_PER_LINE = 90;

/**
 * Chooses which points go on paper. Every step keeps its first point. Extra points are added
 * one round at a time while the sheet still fits on one page. A very large plan keeps just the
 * first point of each step and flows onto more pages.
 */
export function printPoints(plan: RecoveryPlan): Map<string, string[]> {
  const phoneLines = plan.steps.reduce((n, s) => {
    const text = s.contacts.filter((c) => c.phone).map((c) => `${c.label}: ${c.phone}`).join('   ');
    return n + (text ? Math.ceil(text.length / 80) : 0);
  }, 0);
  const sourceLines = Math.ceil(shortSources(plan.steps.flatMap((s) => s.sources)).join('; ').length / CHARS_PER_LINE) + 1;
  const fixed = 3 + plan.groups.length * 1.6 + plan.steps.length + phoneLines + sourceLines + 2;

  const chosen = new Map<string, string[]>(plan.steps.map((s) => [s.id, s.points.slice(0, 1)]));
  let budget = PAGE_LINES - fixed - [...chosen.values()].reduce((n, p) => n + p.length * LINES_PER_POINT, 0);
  const maxRounds = Math.max(0, ...plan.steps.map((s) => s.points.length));
  for (let round = 1; round < maxRounds; round++) {
    const wanting: PlanStep[] = plan.steps.filter((s) => s.points.length > round);
    for (const step of wanting) {
      if (budget < LINES_PER_POINT) return chosen;
      chosen.get(step.id)?.push(step.points[round] as string);
      budget -= LINES_PER_POINT;
    }
  }
  return chosen;
}
