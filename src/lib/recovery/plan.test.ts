import { describe, expect, it } from 'vitest';
import { RECOVERY_STEPS } from '@/content/recovery';
import type { Answers, EventId, PaymentMethod, RecoveryStep, Safety, When, Helper } from '@/content/recovery';
import { buildPlan, matches } from './plan';

const EVENTS: EventId[] = [
  'clicked_link',
  'shared_password',
  'shared_code',
  'remote_access',
  'shared_ssn_medicare',
  'shared_card_bank',
  'sent_money',
  'not_sure',
];
const PAYMENTS: PaymentMethod[] = ['card', 'bank_transfer', 'payment_app', 'gift_card', 'crypto', 'cash_check'];

function make(over: Partial<Answers> = {}): Answers {
  return { safety: 'neither', events: [], payments: [], when: 'today', helper: 'staff', ...over };
}
const ids = (a: Answers) => buildPlan(a).steps.map((s) => s.id);

describe('matches', () => {
  it('matches when there is no condition', () => {
    expect(matches(undefined, make())).toBe(true);
  });
  it('needs every part of a condition', () => {
    const c = { safety: ['danger'] as Safety[], helper: ['staff'] as Helper[] };
    expect(matches(c, make({ safety: 'danger', helper: 'staff' }))).toBe(true);
    expect(matches(c, make({ safety: 'danger', helper: 'self' }))).toBe(false);
    expect(matches(c, make({ safety: 'neither', helper: 'staff' }))).toBe(false);
  });
  it('anyOf matches an event or a payment', () => {
    const c = { anyOf: { events: ['shared_code'] as EventId[], payments: ['gift_card'] as PaymentMethod[] } };
    expect(matches(c, make({ events: ['shared_code'] }))).toBe(true);
    expect(matches(c, make({ events: ['sent_money'], payments: ['gift_card'] }))).toBe(true);
    expect(matches(c, make({ events: ['sent_money'], payments: ['card'] }))).toBe(false);
    expect(matches(c, make())).toBe(false);
  });
  it('ignores payments unless money was sent', () => {
    const c = { anyOf: { payments: ['gift_card'] as PaymentMethod[] } };
    expect(matches(c, make({ events: ['clicked_link'], payments: ['gift_card'] }))).toBe(false);
  });
  it('unlessEvents and unlessWhen exclude', () => {
    expect(matches({ unlessEvents: ['remote_access'] }, make({ events: ['remote_access'] }))).toBe(false);
    expect(matches({ unlessEvents: ['remote_access'] }, make({ events: ['clicked_link'] }))).toBe(true);
    expect(matches({ unlessWhen: ['earlier'] }, make({ when: 'earlier' }))).toBe(false);
    expect(matches({ unlessWhen: ['earlier'] }, make({ when: 'today' }))).toBe(true);
  });
});

describe('buildPlan: single events', () => {
  it('empty events still gives general steps', () => {
    const plan = buildPlan(make());
    expect(ids(make())).toEqual(expect.arrayContaining(['stop-contact', 'send-nothing-more', 'keep-evidence']));
    expect(plan.groups[0]!.label).toBe('Right now');
    expect(plan.scripts).toEqual([]);
  });
  it('clicked_link adds a device scan', () => {
    expect(ids(make({ events: ['clicked_link'] }))).toContain('scan-device');
  });
  it('shared_password adds change-passwords and the email settings check', () => {
    const got = ids(make({ events: ['shared_password'] }));
    expect(got).toContain('change-passwords');
    expect(got).toContain('check-email-settings');
  });
  it('shared_code adds the code account step and a bank call', () => {
    const got = ids(make({ events: ['shared_code'] }));
    expect(got).toContain('secure-code-account');
    expect(got).toContain('call-bank');
  });
  it('remote_access adds no-banking-on-device and scan', () => {
    const got = ids(make({ events: ['remote_access'] }));
    expect(got).toContain('no-banking-on-device');
    expect(got).toContain('scan-device');
    expect(got).toContain('call-bank');
  });
  it('shared_ssn_medicare adds identity steps', () => {
    const got = ids(make({ events: ['shared_ssn_medicare'] }));
    expect(got).toEqual(expect.arrayContaining(['freeze-credit', 'call-medicare', 'identity-theft-plan']));
  });
  it('shared_card_bank adds a bank call', () => {
    expect(ids(make({ events: ['shared_card_bank'] }))).toContain('call-bank');
  });
  it('sent_money alone adds reports', () => {
    const got = ids(make({ events: ['sent_money'] }));
    expect(got).toEqual(expect.arrayContaining(['report-police', 'report-ic3']));
  });
});

describe('buildPlan: each payment alone', () => {
  const expected: Record<PaymentMethod, string> = {
    card: 'call-bank',
    bank_transfer: 'call-wire-company',
    payment_app: 'report-payment-app',
    gift_card: 'call-gift-card-company',
    crypto: 'call-crypto-company',
    cash_check: 'stop-mailed-cash',
  };
  for (const p of PAYMENTS) {
    it(`${p} gives ${expected[p]}`, () => {
      expect(ids(make({ events: ['sent_money'], payments: [p] }))).toContain(expected[p]);
    });
  }
  it('payments are ignored without sent_money', () => {
    const got = ids(make({ events: ['clicked_link'], payments: PAYMENTS }));
    for (const id of Object.values(expected)) {
      if (id !== 'call-bank') expect(got).not.toContain(id);
    }
  });
  it('cash step is hidden when it happened earlier', () => {
    expect(ids(make({ events: ['sent_money'], payments: ['cash_check'], when: 'earlier' }))).not.toContain(
      'stop-mailed-cash',
    );
  });
});

describe('buildPlan: combined and ordering', () => {
  const big = make({
    events: ['remote_access', 'shared_password', 'sent_money', 'shared_ssn_medicare'],
    payments: ['gift_card', 'bank_transfer'],
  });
  it('has exactly one call-bank step for many events', () => {
    const plan = buildPlan(big);
    expect(plan.steps.filter((s) => s.id === 'call-bank')).toHaveLength(1);
    expect(plan.scripts.map((s) => s.id)).toEqual(expect.arrayContaining(['bank', 'gift_card', 'wire_company']));
    expect(new Set(plan.scripts.map((s) => s.id)).size).toBe(plan.scripts.length);
  });
  it('danger puts call-911 first', () => {
    const plan = buildPlan({ ...big, safety: 'danger' });
    expect(plan.steps[0]!.id).toBe('call-911');
    expect(buildPlan(make()).steps.map((s) => s.id)).not.toContain('call-911');
  });
  it('in_contact shows the hang-up point', () => {
    const stop = buildPlan(make({ safety: 'in_contact' })).steps.find((s) => s.id === 'stop-contact')!;
    expect(stop.points.some((p) => p.startsWith('Hang up now'))).toBe(true);
    const calm = buildPlan(make()).steps.find((s) => s.id === 'stop-contact')!;
    expect(calm.points.some((p) => p.startsWith('Hang up now'))).toBe(false);
  });
  it('remote access means scan before passwords, and no early change-passwords', () => {
    const got = ids(make({ events: ['remote_access', 'shared_password'] }));
    expect(got).not.toContain('change-passwords');
    expect(got.indexOf('scan-device')).toBeLessThan(got.indexOf('change-passwords-after-scan'));
    // Spec change: passwords are first changed on another device, right after the bank call.
    expect(got).toContain('change-passwords-other-device');
    expect(got.indexOf('call-bank')).toBeLessThan(got.indexOf('change-passwords-other-device'));
    expect(got.indexOf('change-passwords-other-device')).toBeLessThan(got.indexOf('scan-device'));
  });
  it('a bank call follows password, payment app, and not-sure answers, but not an empty one', () => {
    expect(ids(make({ events: ['shared_password'] }))).toContain('call-bank');
    expect(ids(make({ events: ['sent_money'], payments: ['payment_app'] }))).toContain('call-bank');
    expect(ids(make({ events: ['not_sure'] }))).toContain('call-bank');
    expect(ids(make({ events: [] }))).not.toContain('call-bank');
  });
  it('without remote access, passwords change right away', () => {
    const got = ids(make({ events: ['shared_password'] }));
    expect(got).toContain('change-passwords');
    expect(got).not.toContain('change-passwords-after-scan');
  });
  it('helper self vs staff changes the trusted-person step', () => {
    const self = ids(make({ helper: 'self' }));
    const staff = ids(make({ helper: 'staff' }));
    expect(self).toContain('trusted-person-self');
    expect(self).not.toContain('trusted-person');
    expect(staff).toContain('trusted-person');
    expect(staff).not.toContain('trusted-person-self');
  });
  it('groups are in phase order, labelled, and empty groups omitted', () => {
    const plan = buildPlan(make());
    expect(plan.groups.every((g) => g.steps.length > 0)).toBe(true);
    expect(plan.groups.map((g) => g.label)).toEqual(['Right now', 'Within the hour', 'Today', 'This week'].filter((l) =>
      plan.groups.some((g) => g.label === l),
    ));
  });
  it('step sources include sources of shown points, deduped', () => {
    const plan = buildPlan(make({ events: ['shared_card_bank'] }));
    const bank = plan.steps.find((s) => s.id === 'call-bank')!;
    const urls = bank.sources.map((s) => s.sourceUrl);
    expect(new Set(urls).size).toBe(urls.length);
    expect(bank.sources.length).toBeGreaterThan(1);
    const noPoint = buildPlan(make({ events: ['sent_money'], payments: ['card'] })).steps.find((s) => s.id === 'call-bank')!;
    expect(noPoint.sources.length).toBeLessThan(bank.sources.length + 1);
  });
});

describe('buildPlan: duplicate ids', () => {
  const src = RECOVERY_STEPS[0]!.sources;
  const base: RecoveryStep = {
    id: 'dup',
    phase: 'today',
    order: 5,
    kind: 'protect',
    action: 'A',
    reason: 'R',
    points: [{ text: 'one' }],
    sources: src,
  };
  it('merges into the earliest position with joined points', () => {
    const other: RecoveryStep = { ...base, phase: 'now', order: 1, points: [{ text: 'two' }, { text: 'one' }] };
    const plan = buildPlan(make(), [base, other]);
    expect(plan.steps).toHaveLength(1);
    expect(plan.steps[0]!.phase).toBe('now');
    expect(plan.steps[0]!.points).toEqual(['one', 'two']);
  });
  it('is stable for equal order', () => {
    const a: RecoveryStep = { ...base, id: 'a', order: 1 };
    const b: RecoveryStep = { ...base, id: 'b', order: 1 };
    expect(buildPlan(make(), [a, b]).steps.map((s) => s.id)).toEqual(['a', 'b']);
  });
});

function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let m = 0; m < 1 << items.length; m++) out.push(items.filter((_, i) => m & (1 << i)));
  return out;
}

describe('buildPlan: exhaustive properties', () => {
  const paymentSamples: PaymentMethod[][] = [
    [],
    ['card'],
    ['gift_card'],
    ['cash_check'],
    ['bank_transfer', 'payment_app'],
    PAYMENTS,
  ];
  const safeties: Safety[] = ['danger', 'in_contact', 'neither'];
  const whens: When[] = ['within_hour', 'today', 'this_week', 'earlier'];
  const helpers: Helper[] = ['self', 'family', 'staff'];

  it('holds for every combination', () => {
    let count = 0;
    for (const safety of safeties) {
      for (const events of subsets(EVENTS)) {
        for (const payments of paymentSamples) {
          for (const when of whens) {
            for (const helper of helpers) {
              const answers: Answers = { safety, events, payments, when, helper };
              const snapshot = JSON.stringify(answers);
              const plan = buildPlan(answers);
              expect(JSON.stringify(answers)).toBe(snapshot);
              count++;

              const idList = plan.steps.map((s) => s.id);
              if (new Set(idList).size !== idList.length) throw new Error(`duplicate ids ${snapshot}`);
              if (safety === 'danger' && plan.steps[0]?.id !== 'call-911') throw new Error(`911 not first ${snapshot}`);

              let lastEarly = -1;
              let firstMoney = Infinity;
              let firstReport = Infinity;
              plan.steps.forEach((s, i) => {
                if (new Set(s.points).size !== s.points.length) throw new Error(`dup points ${s.id}`);
                if (s.sources.length === 0) throw new Error(`no source ${s.id}`);
                const urls = s.sources.map((x) => x.sourceUrl);
                if (new Set(urls).size !== urls.length) throw new Error(`dup sources ${s.id}`);
                if (s.kind === 'danger' || s.kind === 'contact') lastEarly = i;
                if (s.kind === 'money') firstMoney = Math.min(firstMoney, i);
                if (s.kind === 'report') firstReport = Math.min(firstReport, i);
              });
              if (lastEarly > firstMoney) throw new Error(`contact after money ${snapshot}`);
              if (firstMoney !== Infinity && firstMoney > firstReport) throw new Error(`report before money ${snapshot}`);
              const lastMoney = plan.steps.reduce((acc, s, i) => (s.kind === 'money' ? i : acc), -1);
              if (lastMoney > firstReport) throw new Error(`report before money ${snapshot}`);
            }
          }
        }
      }
    }
    expect(count).toBe(3 * 256 * 6 * 4 * 3);
  });
});

describe('money sent but nobody knows how', () => {
  it('still says to call the bank', () => {
    const plan = buildPlan({ safety: 'neither', events: ['sent_money'], payments: [], when: 'today', helper: 'staff' });
    const bank = plan.steps.find((s) => s.id === 'call-bank');
    expect(bank?.phase).toBe('now');
    expect(bank?.points.join(' ')).toContain('look at recent payments');
  });
});
