import { describe, expect, it } from 'vitest';
import { buildPlan } from '@/lib/recovery/plan';
import { RECOVERY_STEPS, type Answers } from '@/content/recovery';
import { printContacts, printPoints } from './printPoints';

const base: Answers = { safety: 'neither', events: [], payments: [], when: 'today', helper: 'staff' };
const everything: Answers = {
  ...base,
  safety: 'danger',
  events: ['clicked_link', 'shared_password', 'shared_code', 'remote_access', 'shared_ssn_medicare', 'shared_card_bank', 'sent_money', 'not_sure'],
  payments: ['card', 'bank_transfer', 'payment_app', 'gift_card', 'crypto', 'cash_check'],
};

describe('printPoints', () => {
  it('never drops a point that depends on the answers, even in the biggest plan', () => {
    for (const answers of [everything, { ...base, events: ['remote_access', 'shared_password', 'sent_money'] as Answers['events'], payments: ['gift_card'] as Answers['payments'] }]) {
      const plan = buildPlan(answers);
      const { points } = printPoints(plan);
      for (const s of plan.steps) for (const p of s.answerPoints) expect(points.get(s.id)).toContain(p);
    }
  });

  it('never drops a warning against calling the scammer or handing over more money', () => {
    const warnings = RECOVERY_STEPS.flatMap((s) => (s.points ?? []).filter((p) => p.alwaysPrint).map((p) => ({ id: s.id, text: p.text })));
    expect(warnings.map((w) => w.id).sort()).toEqual(['call-bank', 'call-gift-card-company', 'report-payment-app', 'send-nothing-more']);
    for (const payment of everything.payments) {
      const plan = buildPlan({ ...everything, payments: [payment] });
      const { points } = printPoints(plan);
      for (const w of warnings) if (plan.steps.some((s) => s.id === w.id)) expect(points.get(w.id)).toContain(w.text);
    }
  });

  it('reports when generic points were left out, and only then', () => {
    const big = printPoints(buildPlan(everything));
    expect(big.omitted).toBe(true);
    const total = [...big.points.values()].reduce((n, p) => n + p.length, 0);
    const all = buildPlan(everything).steps.reduce((n, s) => n + s.points.length, 0);
    expect(total).toBeLessThan(all);
  });

  it('prints every point of a small plan and reports nothing left out', () => {
    const plan = buildPlan({ ...base, events: ['clicked_link'] });
    const { points, omitted } = printPoints(plan);
    expect(omitted).toBe(false);
    for (const s of plan.steps) expect(points.get(s.id)).toEqual(s.points);
  });

  it('prints web addresses as short text', () => {
    const plan = buildPlan({ ...base, events: ['shared_ssn_medicare'] });
    const lines = plan.steps.flatMap(printContacts);
    expect(lines.some((l) => l.includes('annualcreditreport.com'))).toBe(true);
    expect(lines.every((l) => !l.includes('https://'))).toBe(true);
  });

  it('prints the full address of the gift card list, and a bare site as its host', () => {
    const plan = buildPlan({ ...base, events: ['sent_money'], payments: ['gift_card'] });
    const lines = plan.steps.flatMap(printContacts);
    expect(lines).toContain(
      'Other gift card companies (FTC list): consumer.ftc.gov/articles/avoiding-and-reporting-gift-card-scams',
    );
    const reports = buildPlan({ ...base, events: ['sent_money'] }).steps.flatMap(printContacts);
    expect(reports).toContain('ReportFraud.ftc.gov: reportfraud.ftc.gov');
  });
});
