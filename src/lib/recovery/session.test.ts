import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PartialAnswers } from './session';
import {
  clearSession,
  emptySession,
  firstUnanswered,
  hasProgressToLose,
  isComplete,
  loadSession,
  questionOrder,
  saveSession,
  toAnswers,
} from './session';

afterEach(() => {
  window.sessionStorage.clear();
  vi.restoreAllMocks();
});

describe('session storage', () => {
  it('round-trips answers, ticks and facts', () => {
    saveSession({
      answers: { safety: 'neither', events: ['sent_money'], payments: ['gift_card'], when: 'today', helper: 'staff' },
      done: ['call-bank'],
      sigs: { 'call-bank': 'abc' },
      facts: { whatHappened: 'A call' },
    });
    const loaded = loadSession();
    expect(loaded.answers.payments).toEqual(['gift_card']);
    expect(loaded.done).toEqual(['call-bank']);
    expect(loaded.sigs).toEqual({ 'call-bank': 'abc' });
    expect(loaded.facts.whatHappened).toBe('A call');
  });

  it('masks typed facts before saving', () => {
    saveSession({ answers: {}, done: [], sigs: {}, facts: { whatHappened: 'card 4111 1111 1111 1111' } });
    const raw = window.sessionStorage.getItem('first-hour:recovery') ?? '';
    expect(raw).not.toContain('4111');
    expect(loadSession().facts.whatHappened).toBe('card [card number hidden]');
  });

  it('stores nothing for an empty session', () => {
    saveSession(emptySession());
    expect(window.sessionStorage.length).toBe(0);
  });

  it('clears', () => {
    saveSession({ ...emptySession(), done: ['x'] });
    clearSession();
    expect(loadSession()).toEqual(emptySession());
  });

  it('drops bad data instead of throwing', () => {
    window.sessionStorage.setItem('first-hour:recovery', '{not json');
    expect(loadSession()).toEqual(emptySession());
    window.sessionStorage.setItem(
      'first-hour:recovery',
      JSON.stringify({ answers: { safety: 'bogus', events: ['nope', 'sent_money'], when: 7 }, done: [1, 'a'], sigs: {}, facts: { amount: 5 } }),
    );
    const s = loadSession();
    expect(s.answers).toEqual({ events: ['sent_money'] });
    expect(s.done).toEqual(['a']);
    expect(s.facts).toEqual({});
  });

  it('swallows storage errors', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => saveSession({ ...emptySession(), done: ['x'] })).not.toThrow();
    expect(loadSession()).toEqual(emptySession());
    expect(() => clearSession()).not.toThrow();
  });
});

describe('question order', () => {
  it('skips the money question when no money was sent', () => {
    expect(questionOrder({ events: ['clicked_link'] })).toEqual(['safety', 'events', 'when', 'helper']);
    expect(questionOrder({})).toEqual(['safety', 'events', 'when', 'helper']);
  });
  it('asks it when money was sent', () => {
    expect(questionOrder({ events: ['sent_money'] })).toEqual(['safety', 'events', 'payments', 'when', 'helper']);
  });
  it('finds the first unanswered question', () => {
    expect(firstUnanswered({})).toBe('safety');
    expect(firstUnanswered({ safety: 'neither', events: [] })).toBe('when');
    expect(firstUnanswered({ safety: 'neither', events: ['sent_money'], when: 'today', helper: 'self' })).toBe('payments');
  });
  it('treats an empty list as an answer', () => {
    expect(firstUnanswered({ safety: 'neither', events: [], when: 'today', helper: 'self' })).toBe('plan');
  });
});

describe('answers', () => {
  const base: PartialAnswers = { safety: 'neither', events: ['sent_money'], when: 'today', helper: 'staff' };
  it('is incomplete until every question is answered', () => {
    expect(isComplete({ ...base })).toBe(false);
    expect(toAnswers({ ...base })).toBeNull();
  });
  it('drops payments when no money was sent', () => {
    const a = toAnswers({ safety: 'neither', events: ['clicked_link'], payments: ['card'], when: 'today', helper: 'self' });
    expect(a?.payments).toEqual([]);
  });
  it('keeps payments when money was sent', () => {
    expect(toAnswers({ ...base, payments: ['card'] })?.payments).toEqual(['card']);
  });
});

describe('hasProgressToLose', () => {
  it('is false for answers alone', () => {
    expect(hasProgressToLose({ answers: { safety: 'neither' }, done: [], sigs: {}, facts: {} })).toBe(false);
  });
  it('is true after a tick or a typed fact', () => {
    expect(hasProgressToLose({ answers: {}, done: ['a'], sigs: {}, facts: {} })).toBe(true);
    expect(hasProgressToLose({ answers: {}, done: [], sigs: {}, facts: { amount: '$5' } })).toBe(true);
  });
});
