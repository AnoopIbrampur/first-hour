import { describe, expect, it } from 'vitest';
import { buildPlan } from '@/lib/recovery/plan';
import type { Answers } from '@/content/recovery';
import { printPoints } from './printPoints';

const base: Answers = { safety: 'neither', events: [], payments: [], when: 'today', helper: 'staff' };

describe('printPoints', () => {
  it('keeps the first point of every step', () => {
    const plan = buildPlan({ ...base, events: ['remote_access', 'shared_password', 'sent_money'], payments: ['gift_card'] });
    const chosen = printPoints(plan);
    for (const s of plan.steps) expect(chosen.get(s.id)).toEqual(s.points.slice(0, chosen.get(s.id)?.length ?? 0));
    for (const s of plan.steps.filter((x) => x.points.length > 0)) expect(chosen.get(s.id)?.length).toBeGreaterThanOrEqual(1);
  });

  it('adds more points for a small plan', () => {
    const plan = buildPlan(base);
    const total = [...printPoints(plan).values()].reduce((n, p) => n + p.length, 0);
    const all = plan.steps.reduce((n, s) => n + s.points.length, 0);
    expect(total).toBe(all);
  });
});
