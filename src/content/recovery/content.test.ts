import { describe, expect, it } from 'vitest';
import { CALL_SCRIPTS, RECOVERY_STEPS, SOURCES } from './index';
import type { OfficialContact, RecoveryStep, Source, StepKind } from './types';

const OFFICIAL_HOSTS = [
  'consumer.ftc.gov',
  'reportfraud.ftc.gov',
  'www.identitytheft.gov',
  'www.ic3.gov',
  'www.consumerfinance.gov',
  'www.ssa.gov',
  'www.medicare.gov',
  'www.cisa.gov',
];

const AGENCY_HOSTS: Record<Source['agency'], string[]> = {
  FTC: ['consumer.ftc.gov', 'reportfraud.ftc.gov'],
  'IdentityTheft.gov': ['www.identitytheft.gov'],
  'FBI IC3': ['www.ic3.gov'],
  CFPB: ['www.consumerfinance.gov'],
  SSA: ['www.ssa.gov'],
  Medicare: ['www.medicare.gov'],
  CISA: ['www.cisa.gov'],
};

const PHASES = ['now', 'hour', 'today', 'week'];
const KINDS: StepKind[] = ['danger', 'contact', 'money', 'access', 'evidence', 'protect', 'report'];

function allSources(): Source[] {
  const found: Source[] = [...Object.values(SOURCES)];
  for (const step of RECOVERY_STEPS) {
    found.push(...step.sources);
    for (const point of step.points ?? []) if (point.source) found.push(point.source);
  }
  for (const script of Object.values(CALL_SCRIPTS)) found.push(...script.sources);
  return found;
}

function allContacts(): OfficialContact[] {
  return RECOVERY_STEPS.flatMap((s) => s.contacts ?? []);
}

function stepTexts(step: RecoveryStep): string[] {
  return [step.action, step.reason, ...(step.points ?? []).map((p) => p.text)];
}

function scriptTexts(): string[] {
  return Object.values(CALL_SCRIPTS).flatMap((s) => [
    s.title,
    s.findNumber,
    ...s.lines,
    ...s.askBeforeHangingUp,
  ]);
}

function allTexts(): string[] {
  return [...RECOVERY_STEPS.flatMap(stepTexts), ...scriptTexts()];
}

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.?!])\s+(?=[A-Z“"(])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

describe('recovery steps', () => {
  it('has unique kebab-case ids', () => {
    const ids = RECOVERY_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(RECOVERY_STEPS.map((s) => [s.id, s] as const))('%s is complete', (_id, step) => {
    expect(PHASES).toContain(step.phase);
    expect(KINDS).toContain(step.kind);
    expect(Number.isFinite(step.order)).toBe(true);
    expect(step.action.trim()).not.toBe('');
    expect(step.reason.trim()).not.toBe('');
    expect(step.sources.length).toBeGreaterThanOrEqual(1);
  });
});

describe('sources', () => {
  it('has at least one source in use', () => {
    expect(allSources().length).toBeGreaterThan(0);
  });

  it.each(allSources().map((s) => [s.sourceUrl, s] as const))(
    '%s is official and dated',
    (_url, source) => {
      const url = new URL(source.sourceUrl);
      expect(url.protocol).toBe('https:');
      expect(OFFICIAL_HOSTS).toContain(url.hostname);
      expect(AGENCY_HOSTS[source.agency]).toContain(url.hostname);
      expect(source.title.trim()).not.toBe('');

      expect(source.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const date = new Date(`${source.checkedOn}T00:00:00Z`);
      expect(Number.isNaN(date.getTime())).toBe(false);
      expect(date.toISOString().slice(0, 10)).toBe(source.checkedOn);
      expect(date.getTime()).toBeLessThanOrEqual(Date.now());
    },
  );
});

describe('contacts', () => {
  it('each has a phone or an https url', () => {
    for (const c of allContacts()) {
      expect(c.label.trim()).not.toBe('');
      expect(Boolean(c.phone) || Boolean(c.url), c.label).toBe(true);
    }
  });

  it('phones are 911 or 1-XXX-XXX-XXXX', () => {
    for (const c of allContacts()) {
      if (c.phone) expect(c.phone, c.label).toMatch(/^(911|1-\d{3}-\d{3}-\d{4})$/);
    }
  });

  it('urls are https and on official hosts', () => {
    const hosts = [...OFFICIAL_HOSTS, 'www.annualcreditreport.com'];
    for (const c of allContacts()) {
      if (!c.url) continue;
      const url = new URL(c.url);
      expect(url.protocol, c.label).toBe('https:');
      expect(hosts, c.label).toContain(url.hostname);
    }
  });
});

describe('scripts', () => {
  it('every scriptId on a step exists', () => {
    for (const step of RECOVERY_STEPS) {
      if (step.scriptId) expect(CALL_SCRIPTS[step.scriptId], step.id).toBeDefined();
    }
  });

  it('each script id equals its key and has sources', () => {
    for (const [key, script] of Object.entries(CALL_SCRIPTS)) {
      expect(script.id).toBe(key);
      expect(script.sources.length).toBeGreaterThanOrEqual(1);
      expect(script.lines.length).toBeGreaterThan(0);
    }
  });
});

describe('text rules', () => {
  const banned: [string, RegExp][] = [
    ['guarantee', /guarantee/i],
    ['fell for', /fell for/i],
    ['AI', /\bAI\b/],
    ['promise of money back', /you will get your money back/i],
    ['safe', /\bsafe\b/i],
    ['legitimate', /\blegitimate\b/i],
    ['verified', /\bverified\b/i],
  ];

  it.each(banned)('never says "%s"', (_name, pattern) => {
    const hits = allTexts().filter((t) => pattern.test(t));
    expect(hits).toEqual([]);
  });

  it('no script asks for a full account, card or Social Security number, password or code', () => {
    const sensitive =
      /(account|card|social security)\s+number|\bpassword\b|\bPIN\b|\b(one-time|verification|security)?\s*code\b|\b\d{9,}\b/i;
    // A line that only tells what the scammer got ("tricked me into giving them ...")
    // describes the past. It does not ask the reader for the number.
    const pastNarrative = /tricked me into/i;
    const hits = Object.values(CALL_SCRIPTS).flatMap((s) =>
      [s.findNumber, ...s.lines, ...s.askBeforeHangingUp].filter(
        (t) => sensitive.test(t) && !pastNarrative.test(t),
      ),
    );
    expect(hits).toEqual([]);
  });

  it.each(RECOVERY_STEPS.map((s) => [s.id, s] as const))(
    '%s averages 16 words or fewer per sentence',
    (_id, step) => {
      const all = stepTexts(step).flatMap(sentences);
      const avg = all.reduce((n, s) => n + words(s), 0) / all.length;
      expect(avg).toBeLessThanOrEqual(16);
    },
  );
});

describe('ordering', () => {
  const byPhase = PHASES.map((p) => [p, RECOVERY_STEPS.filter((s) => s.phase === p)] as const);

  it.each(byPhase)('phase %s has no ambiguous order ties', (_phase, steps) => {
    for (let i = 0; i < steps.length; i++) {
      for (let j = i + 1; j < steps.length; j++) {
        const a = steps[i]!;
        const b = steps[j]!;
        if (a.order !== b.order) continue;
        const ha = a.condition?.helper;
        const hb = b.condition?.helper;
        const exclusive = ha && hb && !ha.some((h) => hb.includes(h));
        expect(exclusive, `${a.id} and ${b.id} share order ${a.order}`).toBe(true);
      }
    }
  });

  it('in phase now, danger comes before contact before everything else', () => {
    const rank = (k: StepKind) => (k === 'danger' ? 0 : k === 'contact' ? 1 : 2);
    const now = RECOVERY_STEPS.filter((s) => s.phase === 'now').sort((a, b) => a.order - b.order);
    for (let i = 1; i < now.length; i++) {
      expect(rank(now[i]!.kind), `${now[i]!.id} after ${now[i - 1]!.id}`).toBeGreaterThanOrEqual(
        rank(now[i - 1]!.kind),
      );
    }
  });

  it.each(byPhase)('in phase %s, reports come after all money steps', (_phase, steps) => {
    const lastMoney = Math.max(-1, ...steps.filter((s) => s.kind === 'money').map((s) => s.order));
    for (const r of steps.filter((s) => s.kind === 'report')) {
      expect(r.order, r.id).toBeGreaterThan(lastMoney);
    }
  });

  it('no report step is in phase now', () => {
    expect(RECOVERY_STEPS.filter((s) => s.phase === 'now' && s.kind === 'report')).toEqual([]);
  });
});
