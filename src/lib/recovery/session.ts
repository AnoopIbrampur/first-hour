import type { Answers, EventId, Helper, PaymentMethod, Safety, When } from '@/content/recovery';
import { maskSensitive } from '@/lib/privacy/mask';
import { EVENT_LABELS, HELPER_LABELS, PAYMENT_LABELS, WHEN_LABELS } from './labels';
import type { ReportFacts } from './reportDraft';

/** Answers given so far. A field is missing until its question has been answered. */
export interface PartialAnswers {
  safety?: Safety;
  events?: EventId[];
  payments?: PaymentMethod[];
  when?: When;
  helper?: Helper;
}

export interface RecoverySession {
  answers: PartialAnswers;
  done: string[];
  /** What each ticked step looked like when it was ticked. See `stepSignature`. */
  sigs: Record<string, string>;
  facts: Partial<ReportFacts>;
}

export type QuestionId = 'safety' | 'events' | 'payments' | 'when' | 'helper';

const KEY = 'first-hour:recovery';

const SAFETY: Safety[] = ['danger', 'in_contact', 'neither'];
const FACT_KEYS: (keyof ReportFacts)[] = [
  'whatHappened',
  'whenHappened',
  'howContacted',
  'scammerName',
  'scammerContact',
  'amount',
  'paymentDetails',
  'moneyWentTo',
];

export function emptySession(): RecoverySession {
  return { answers: {}, done: [], sigs: {}, facts: {} };
}

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function pickList<T extends string>(value: unknown, allowed: readonly T[]): T[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return allowed.filter((a) => value.includes(a));
}

/** Reads and checks what was saved. Anything odd is dropped. Never throws. */
export function loadSession(): RecoverySession {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return emptySession();
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return emptySession();
    const d = data as Record<string, unknown>;
    const a = (typeof d.answers === 'object' && d.answers !== null ? d.answers : {}) as Record<string, unknown>;
    const answers: PartialAnswers = {};
    const safety = pick(a.safety, SAFETY);
    if (safety) answers.safety = safety;
    const events = pickList(a.events, Object.keys(EVENT_LABELS) as EventId[]);
    if (events) answers.events = events;
    const payments = pickList(a.payments, Object.keys(PAYMENT_LABELS) as PaymentMethod[]);
    if (payments) answers.payments = payments;
    const when = pick(a.when, Object.keys(WHEN_LABELS) as When[]);
    if (when) answers.when = when;
    const helper = pick(a.helper, Object.keys(HELPER_LABELS) as Helper[]);
    if (helper) answers.helper = helper;
    const done = Array.isArray(d.done) ? d.done.filter((x): x is string => typeof x === 'string') : [];
    const sigs: Record<string, string> = {};
    const rawSigs = (typeof d.sigs === 'object' && d.sigs !== null ? d.sigs : {}) as Record<string, unknown>;
    for (const [id, sig] of Object.entries(rawSigs)) if (typeof sig === 'string') sigs[id] = sig;
    const facts: Partial<ReportFacts> = {};
    const f = (typeof d.facts === 'object' && d.facts !== null ? d.facts : {}) as Record<string, unknown>;
    for (const key of FACT_KEYS) if (typeof f[key] === 'string') facts[key] = f[key];
    return { answers, done, sigs, facts };
  } catch {
    return emptySession();
  }
}

function isEmpty(session: RecoverySession): boolean {
  return (
    Object.keys(session.answers).length === 0 &&
    session.done.length === 0 &&
    Object.values(session.facts).every((v) => !v)
  );
}

/**
 * Saves to sessionStorage, which ends with the tab. Typed report facts are masked first so a
 * card number, code or password that slipped in is never stored. Never throws.
 */
export function saveSession(session: RecoverySession): void {
  try {
    if (isEmpty(session)) {
      window.sessionStorage.removeItem(KEY);
      return;
    }
    const facts: Partial<ReportFacts> = {};
    for (const key of FACT_KEYS) {
      const value = session.facts[key];
      if (value) facts[key] = maskSensitive(value).text;
    }
    window.sessionStorage.setItem(KEY, JSON.stringify({ ...session, facts }));
  } catch {
    // Storage may be full, blocked or turned off. The page keeps working from memory.
  }
}

export function clearSession(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

/** The questions to ask for these answers, in order. The money question only follows "Sent money". */
export function questionOrder(answers: PartialAnswers): QuestionId[] {
  const sentMoney = answers.events?.includes('sent_money') ?? false;
  return sentMoney ? ['safety', 'events', 'payments', 'when', 'helper'] : ['safety', 'events', 'when', 'helper'];
}

function answered(answers: PartialAnswers, id: QuestionId): boolean {
  return answers[id] !== undefined;
}

/** The first question without an answer, or `plan` when every question has one. */
export function firstUnanswered(answers: PartialAnswers): QuestionId | 'plan' {
  return questionOrder(answers).find((id) => !answered(answers, id)) ?? 'plan';
}

export function isComplete(answers: PartialAnswers): boolean {
  return firstUnanswered(answers) === 'plan';
}

/** Builds full answers. Payments are empty unless money was sent. */
export function toAnswers(answers: PartialAnswers): Answers | null {
  const { safety, events, when, helper } = answers;
  if (!isComplete(answers) || !safety || !events || !when || !helper) return null;
  return { safety, events, when, helper, payments: events.includes('sent_money') ? (answers.payments ?? []) : [] };
}

/** True when anything has been ticked or typed, so starting over would lose work. */
export function hasProgressToLose(session: RecoverySession): boolean {
  return session.done.length > 0 || Object.values(session.facts).some((v) => !!v);
}
