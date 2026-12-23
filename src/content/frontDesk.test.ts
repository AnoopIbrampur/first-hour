import { describe, expect, it } from 'vitest';
import { config } from '@/config';
import { FRONT_DESK } from './frontDesk';
import { RECOVERY_STEPS } from './recovery';
import { reportLines, sourceLine, typedAddress } from '@/lib/frontDesk';

const byId = new Map(RECOVERY_STEPS.map((s) => [s.id, s]));

function allText(): string[] {
  const { steps, reports, plan, contacts, ...rest } = FRONT_DESK;
  return [
    ...Object.values(rest),
    ...steps.flatMap((s) => [s.action, s.detail]),
    ...reports.flatMap((r) => [r.label, ...r.contacts, r.note ?? '']),
    ...Object.values(plan),
    contacts.heading,
    ...contacts.lines,
    contacts.note,
    ...reportLines().flatMap((r) => [r.label, r.note ?? '', ...r.items.map((i) => i.text)]),
    sourceLine(),
  ].filter((t) => typeof t === 'string');
}

describe('front-desk content', () => {
  it('names only recovery steps that exist, in the same phase, with a source', () => {
    for (const step of FRONT_DESK.steps) {
      for (const id of step.from) {
        const found = byId.get(id);
        expect(found, id).toBeDefined();
        expect(found!.phase, `${id} phase`).toBe(step.phase);
        expect(found!.sources.length, `${id} sources`).toBeGreaterThan(0);
      }
    }
    for (const r of FRONT_DESK.reports) expect(byId.has(r.from), r.from).toBe(true);
  });

  it('starts with the 911 step, and phases only move forward', () => {
    expect(FRONT_DESK.steps[0]!.from).toEqual(['call-911']);
    const order = ['now', 'hour', 'today', 'week'];
    const phases = FRONT_DESK.steps.map((s) => order.indexOf(s.phase));
    expect(phases).toEqual([...phases].sort((a, b) => a - b));
  });

  it('finds every report contact in the recovery steps', () => {
    const lines = reportLines();
    expect(lines.map((l) => l.items.map((i) => i.text))).toEqual([
      ['ReportFraud.ftc.gov', '1-877-382-4357'],
      ['ic3.gov'],
      ['1-833-372-8311'],
    ]);
    const phones = RECOVERY_STEPS.flatMap((s) => s.contacts ?? []).flatMap((c) => (c.phone ? [c.phone] : []));
    for (const item of lines.flatMap((l) => l.items)) {
      if (item.kind === 'phone') expect(phones).toContain(item.text);
    }
  });

  it('throws when a contact is missing, so nothing prints blank', () => {
    const real = FRONT_DESK.reports[0]!;
    const saved = real.contacts;
    (real as { contacts: unknown }).contacts = ['A contact that was renamed'];
    try {
      expect(() => reportLines()).toThrow(/no contact/);
    } finally {
      (real as { contacts: unknown }).contacts = saved;
    }
  });

  it('builds the source line from the steps it repeats', () => {
    expect(sourceLine()).toBe('Steps come from: FBI IC3, FTC, SSA. Last checked December 22, 2026.');
  });

  it('uses no words the safety rules forbid', () => {
    for (const text of allText()) {
      expect(text).not.toMatch(/safe to|legitimate|verified|guarantee|fell for/i);
      expect(text).not.toMatch(/\bAI\b/);
    }
  });

  it('points at the live site with a final slash', () => {
    expect(config.siteUrl.startsWith('https://')).toBe(true);
    expect(config.siteUrl.endsWith('/')).toBe(true);
    expect(typedAddress()).toBe('anoopibrampur.github.io/first-hour');
  });
});
