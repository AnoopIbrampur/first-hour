import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { rulesDetector } from './rulesDetector';
import type { InputKind, RiskLevel } from './types';

// The development sets are the only labelled data the rules may be tuned on.
// Never read data/heldout from here.
// Note: set 1 was used while writing the first rules. Set 2 was written blind to those rules;
// its first (untuned) result was 34% of scams careful or high, and the concept detectors were
// then built from the patterns it showed. Set 3's first run was 84% of scams careful or high.
// Set 4's blind first run by the lead was 79% (59 of 75) with 3 genuine rated high; the 84%
// seen later came after the missed families had been named, so it was not blind. After that
// the general word families were extended, so all four sets are tuned data, not a fair
// measure of how the checker does on new wording.
// Set 5's first run (after the warning-word, threat, presence and self-harm changes, before any
// tuning on it) was 87% of scams careful or high (61 of 70) with 5 genuine rated high and 13 careful;
// the general families were then extended from its misses, so it is tuned data too.
interface DevMessage {
  id: string;
  label: 'scam' | 'genuine';
  kind: InputKind;
  category: string;
  text: string;
}

function load(file: string): DevMessage[] {
  return JSON.parse(readFileSync(resolve(process.cwd(), 'data/dev', file), 'utf8')) as DevMessage[];
}

function levelOf(m: DevMessage): RiskLevel | 'cannot_judge' {
  const r = rulesDetector.check({ text: m.text, kind: m.kind }) as Awaited<ReturnType<typeof rulesDetector.check>>;
  return r.status === 'judged' ? r.level : 'cannot_judge';
}

describe.each([['messages.json'], ['messages-2.json'], ['messages-3.json'], ['messages-4.json'], ['messages-5.json']])('development set %s', (file) => {
  const results = load(file).map((m) => ({ m, level: levelOf(m) }));
  const scams = results.filter((r) => r.m.label === 'scam');
  const genuine = results.filter((r) => r.m.label === 'genuine');

  it('rates at least 92% of scams careful or high', () => {
    const misses = scams.filter((r) => r.level !== 'careful' && r.level !== 'high');
    const rate = 1 - misses.length / scams.length;
    const detail = misses.map((r) => `${r.m.id} [${r.m.category}] ${r.level}: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(rate, `Missed scams:\n${detail}`).toBeGreaterThanOrEqual(0.92);
  });

  it('rates at most 2% of genuine messages high', () => {
    const wrong = genuine.filter((r) => r.level === 'high');
    const detail = wrong.map((r) => `${r.m.id} [${r.m.category}]: ${r.m.text.slice(0, 110)}`).join('\n');
    expect(wrong.length / genuine.length, `Genuine rated high:\n${detail}`).toBeLessThanOrEqual(0.02);
  });

  it('rates at most 15% of genuine messages careful', () => {
    const careful = genuine.filter((r) => r.level === 'careful');
    const detail = careful.map((r) => `${r.m.id} [${r.m.category}]: ${r.m.text.slice(0, 110)}`).join('\n');
    console.log(
      `${file}: scams ${scams.length}, careful-or-high ${scams.filter((r) => r.level === 'careful' || r.level === 'high').length}, ` +
        `high ${scams.filter((r) => r.level === 'high').length}; genuine ${genuine.length}, careful ${careful.length}, ` +
        `high ${genuine.filter((r) => r.level === 'high').length}`,
    );
    expect(careful.length / genuine.length, `Genuine rated careful:\n${detail}`).toBeLessThanOrEqual(0.15);
  });
});
