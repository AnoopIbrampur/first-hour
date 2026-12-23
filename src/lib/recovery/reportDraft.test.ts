import { describe, expect, it } from 'vitest';
import type { Answers } from '@/content/recovery';
import { buildReportDraft } from './reportDraft';
import { EVENT_LABELS, HELPER_LABELS, PAYMENT_LABELS, WHEN_LABELS } from './labels';

const base: Answers = { safety: 'neither', events: [], payments: [], when: 'today', helper: 'staff' };

describe('buildReportDraft', () => {
  it('leaves unknowns blank and never prefills the reporter', () => {
    const { text, masked } = buildReportDraft(base, {});
    expect(text).toContain('Name of person making this report: ____');
    expect(text).toContain('Reporting for (the person this happened to): ____');
    expect(text).toContain('Earlier today');
    expect(text).not.toContain('Money');
    expect(masked).toEqual([]);
  });

  it('lists events and omits money unless sent', () => {
    const { text } = buildReportDraft({ ...base, events: ['clicked_link'], payments: ['card'] }, {});
    expect(text).toContain('- Clicked a link');
    expect(text).not.toContain('Credit or debit card');
    expect(text).not.toMatch(/^Money$/m);
  });

  it('includes money details when sent', () => {
    const { text } = buildReportDraft(
      { ...base, events: ['sent_money'], payments: ['gift_card', 'crypto'] },
      { amount: '$500', moneyWentTo: 'A gift card code' },
    );
    expect(text).toMatch(/^Money$/m);
    expect(text).toContain('Amount: $500');
    expect(text).toContain('Gift card; Crypto');
    expect(text).toContain('Where the money went: A gift card code');
  });

  it('masks sensitive text in every field and reports kinds', () => {
    const { text, masked } = buildReportDraft(base, {
      whatHappened: 'They asked for my card 4111 1111 1111 1111 and the code is 123456',
      scammerContact: 'password: hunter2',
    });
    expect(text).not.toContain('4111');
    expect(text).not.toContain('123456');
    expect(text).not.toContain('hunter2');
    expect(masked).toEqual(expect.arrayContaining(['card', 'code', 'password']));
  });

  it('does not mask phone numbers', () => {
    const { text } = buildReportDraft(base, { scammerContact: '1-800-555-0199' });
    expect(text).toContain('1-800-555-0199');
  });

  it('ends by saying nothing has been sent and has no sensitive fields', () => {
    const { text } = buildReportDraft(base, {});
    expect(text.trim().endsWith('Nothing has been sent.')).toBe(true);
    expect(text).not.toMatch(/social security number:|account number:|password:/i);
  });

  it('uses the given when text instead of the answer', () => {
    expect(buildReportDraft(base, { whenHappened: 'Tuesday at 3pm' }).text).toContain('Tuesday at 3pm');
  });
});

describe('labels', () => {
  it('cover every value', () => {
    expect(Object.keys(EVENT_LABELS)).toHaveLength(7);
    expect(Object.keys(PAYMENT_LABELS)).toHaveLength(6);
    expect(Object.keys(WHEN_LABELS)).toHaveLength(4);
    expect(Object.keys(HELPER_LABELS)).toHaveLength(3);
  });
});
