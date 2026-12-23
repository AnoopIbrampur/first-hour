import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CALL_SCRIPTS, RECOVERY_STEPS, SOURCES } from '@/content/recovery';
import { collectExpected, parseBaseline } from './lib';

const baseline = parseBaseline(readFileSync(`${process.cwd()}/data/source-pages.json`, 'utf8'));
const expected = collectExpected(
  [
    ...Object.values(SOURCES),
    ...RECOVERY_STEPS.flatMap((s) => [...s.sources, ...(s.points ?? []).flatMap((p) => (p.source ? [p.source] : []))]),
    ...Object.values(CALL_SCRIPTS).flatMap((s) => s.sources),
  ],
  RECOVERY_STEPS,
);
const hint = 'Run `npm run sources:accept` after reading the pages, then commit data/source-pages.json.';

describe('data/source-pages.json', () => {
  it('has every page we use', () => {
    const missing = expected.pages.map((p) => p.url).filter((u) => !(u in baseline.pages));
    expect(missing, `Pages missing from the baseline. ${hint}`).toEqual([]);
  });
  it('has every phone number on at least one page', () => {
    const known = new Set(Object.values(baseline.pages).flatMap((e) => e.phones));
    const missing = expected.phones.filter((p) => !known.has(p.key)).map((p) => `${p.label}, ${p.display}`);
    expect(missing, `Phone numbers on no page in the baseline. ${hint}`).toEqual([]);
  });
});
