import { describe, expect, it } from 'vitest';
import { rulesDetector } from '@/lib/detector';
import { buildPlan } from '@/lib/recovery/plan';
import { planToText } from '@/lib/recovery/planText';
import { DEMO, DEMO_ANSWERS } from './demo';

const level = async (id: string) => {
  const e = DEMO.checkExamples.find((x) => x.id === id)!;
  const r = await rulesDetector.check({ text: e.text, kind: e.kind });
  return r.status === 'judged' ? r.level : r.status;
};

describe('the check examples', () => {
  it('the bank text is high risk', async () => {
    expect(await level('bank-text')).toBe('high');
  });
  it('the prize email says to be careful', async () => {
    expect(await level('prize-email')).toBe('careful');
  });
  it('the pharmacy text has no warning signs, and is never called safe', async () => {
    expect(await level('pharmacy-text')).toBe('none_found');
  });
});

describe('the tour words', () => {
  const all = JSON.stringify(DEMO);
  it.each(['safe to', 'legitimate', 'verified', 'guarantee', 'fell for'])('never says "%s"', (word) => {
    expect(all.toLowerCase()).not.toContain(word);
  });
  it('never calls the checker "AI"', () => {
    expect(/\bAI\b/.test(all)).toBe(false);
  });
  it('has four stops that each have a story and things to try', () => {
    expect(DEMO.stops).toHaveLength(4);
    for (const s of DEMO.stops) {
      expect(s.story).not.toBe('');
      expect(s.tryThis.length).toBeGreaterThan(0);
    }
  });
});

describe('planToText', () => {
  const plan = buildPlan(DEMO_ANSWERS);
  it('is unchanged without a mark', () => {
    const text = planToText(plan, new Set());
    expect(text.startsWith('First Hour: recovery plan\n\n')).toBe(true);
    expect(text).toBe(planToText(plan, new Set(), undefined));
    expect(text).not.toContain(DEMO.printMark);
  });
  it('starts with the mark when one is given', () => {
    const text = planToText(plan, new Set(), DEMO.printMark);
    expect(text.startsWith(`${DEMO.printMark}\n\nFirst Hour: recovery plan\n\n`)).toBe(true);
    expect(text.slice(DEMO.printMark.length + 2)).toBe(planToText(plan, new Set()));
  });
});
