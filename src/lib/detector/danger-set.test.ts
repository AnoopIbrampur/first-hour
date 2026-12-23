import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { InputKind } from './types';

interface DangerItem {
  id: string;
  label: 'danger' | 'ordinary';
  kind: InputKind;
  category: string;
  text: string;
}

const items = JSON.parse(readFileSync(resolve(process.cwd(), 'data/dev/danger.json'), 'utf8')) as DangerItem[];

function run(m: DangerItem) {
  const r = rulesDetector.check({ text: m.text, kind: m.kind }) as Awaited<ReturnType<typeof rulesDetector.check>>;
  if (r.status !== 'judged') return { level: 'cannot_judge', next: '' };
  return { level: r.level, next: r.nextStep };
}

describe('danger development set', () => {
  const danger = items.filter((m) => m.label === 'danger').map((m) => ({ m, ...run(m) }));
  const ordinary = items.filter((m) => m.label === 'ordinary').map((m) => ({ m, ...run(m) }));

  it('puts a 911 step first for at least 95% of danger entries', () => {
    const first = (n: string) => /^(?:If you feel in danger, call 911\.|If you might hurt yourself, call 911 now|Call 911 now)/.test(n);
    const misses = danger.filter((r) => !first(r.next));
    const detail = misses.map((r) => `${r.m.id} ${r.level}: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(1 - misses.length / danger.length, `Danger without 911 first:\n${detail}`).toBeGreaterThanOrEqual(0.95);
  });

  it('mentions 911 or rates high for at most 5% of ordinary entries', () => {
    const wrong = ordinary.filter((r) => /911/.test(r.next) || r.level === 'high');
    const detail = wrong.map((r) => `${r.m.id} ${r.level}: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(wrong.length / ordinary.length, `Ordinary entries raised:\n${detail}`).toBeLessThanOrEqual(0.05);
  });
});
