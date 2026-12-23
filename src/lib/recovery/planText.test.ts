import { describe, expect, it } from 'vitest';
import { config } from '@/config';
import type { Answers } from '@/content/recovery';
import { buildPlan } from './plan';
import { planToText } from './planText';

const answers: Answers = {
  safety: 'neither',
  events: ['sent_money', 'shared_card_bank'],
  payments: ['card'],
  when: 'today',
  helper: 'staff',
};

describe('planToText', () => {
  const plan = buildPlan(answers);

  it('numbers steps under phase labels with checkboxes', () => {
    const text = planToText(plan, new Set(['stop-contact']));
    expect(text).toContain('RIGHT NOW');
    expect(text).toMatch(/^1\. \[x\] /m);
    expect(text).toMatch(/^2\. \[ \] /m);
    expect(text.match(/^\d+\. \[/gm)).toHaveLength(plan.steps.length);
  });

  it('includes contacts, source names and URLs, and the demo notice last', () => {
    const text = planToText(plan, new Set());
    expect(text).toContain(plan.steps[0]!.sources[0]!.title);
    expect(text).toContain(plan.steps[0]!.sources[0]!.sourceUrl);
    expect(text).toContain('https://');
    expect(text.trim().endsWith(config.demoNotice)).toBe(true);
  });

  it('prints official phone numbers', () => {
    const text = planToText(buildPlan({ ...answers, safety: 'danger' }), new Set());
    expect(text).toContain('Emergency services: 911');
  });
});
