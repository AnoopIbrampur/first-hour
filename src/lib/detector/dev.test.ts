import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { InputKind, RiskLevel } from './types';

// The development set is the only labelled data the rules may be tuned on.
// Never read data/heldout from here.
interface DevMessage {
  id: string;
  label: 'scam' | 'genuine';
  kind: InputKind;
  category: string;
  text: string;
}

const dev = JSON.parse(readFileSync(resolve(process.cwd(), 'data/dev/messages.json'), 'utf8')) as DevMessage[];

function levelOf(m: DevMessage): RiskLevel | 'cannot_judge' {
  const r = rulesDetector.check({ text: m.text, kind: m.kind }) as Awaited<ReturnType<typeof rulesDetector.check>>;
  return r.status === 'judged' ? r.level : 'cannot_judge';
}

describe('development set', () => {
  const results = dev.map((m) => ({ m, level: levelOf(m) }));
  const scams = results.filter((r) => r.m.label === 'scam');
  const genuine = results.filter((r) => r.m.label === 'genuine');

  it('rates at least 95% of scams careful or high', () => {
    const misses = scams.filter((r) => r.level !== 'careful' && r.level !== 'high');
    const rate = 1 - misses.length / scams.length;
    const detail = misses.map((r) => `${r.m.id} [${r.m.category}] ${r.level}: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(rate, `Missed scams:\n${detail}`).toBeGreaterThanOrEqual(0.95);
  });

  it('rates at most 5% of genuine messages high', () => {
    const wrong = genuine.filter((r) => r.level === 'high');
    const rate = wrong.length / genuine.length;
    const detail = wrong.map((r) => `${r.m.id} [${r.m.category}]: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(rate, `Genuine rated high:\n${detail}`).toBeLessThanOrEqual(0.05);
  });

  it('reports how many genuine messages are rated careful', () => {
    const careful = genuine.filter((r) => r.level === 'careful');
    const high = scams.filter((r) => r.level === 'high').length;
    console.log(
      `dev: scams ${scams.length}, careful-or-high ${scams.filter((r) => r.level !== 'none_found' && r.level !== 'cannot_judge').length}, high ${high}; ` +
        `genuine ${genuine.length}, careful ${careful.length} (${((100 * careful.length) / genuine.length).toFixed(1)}%), ` +
        `high ${genuine.filter((r) => r.level === 'high').length}\n` +
        careful.map((r) => `  careful: ${r.m.id} [${r.m.category}]`).join('\n'),
    );
    expect(careful.length / genuine.length).toBeLessThan(0.2);
  });
});
