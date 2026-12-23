import type { PlanStep, RecoveryPlan } from '@/lib/recovery/plan';
import { addressOf, shortSources } from './format';

/** Lines that fit on one Letter page at about 12 pt, less two spare: text wraps differently on each system. */
const PAGE_LINES = 55;
const CHARS_PER_LINE = 90;
/** Bold 12 pt text on the content width of Letter or A4, with margin to spare. */
const PHONE_ROW_CHARS = 70;

/** What prints under a step's action: phone numbers and website names, whole entries. */
export function printContacts(step: PlanStep): string[] {
  const out: string[] = [];
  for (const c of step.contacts) {
    if (c.phone) out.push(`${c.label}: ${c.phone}`);
    if (c.url) out.push(`${c.label}: ${addressOf(c.url)}`);
  }
  return out;
}

/** Rows the contact line of one step needs. Whole entries wrap onto the next row, never split. */
function contactRows(step: PlanStep): number {
  const entries = printContacts(step).map((e) => e.length + 3);
  if (entries.length === 0) return 0;
  let rows = 1;
  let used = 0;
  for (const width of entries) {
    if (used > 0 && used + width > PHONE_ROW_CHARS) {
      rows++;
      used = 0;
    }
    // An address longer than a row wraps at its slashes onto more rows.
    if (width > PHONE_ROW_CHARS) rows += Math.ceil(width / PHONE_ROW_CHARS) - 1;
    used += Math.min(width, PHONE_ROW_CHARS);
  }
  return rows;
}

const pointLines = (text: string) => Math.max(1, Math.ceil(text.length / CHARS_PER_LINE));

export interface PrintChoice {
  points: Map<string, string[]>;
  /** True when a generic point was left off the paper. */
  omitted: boolean;
}

/**
 * Chooses which points go on paper. Every point that depends on the person's answers, or is marked
 * `alwaysPrint`, always prints. Generic points are added one round at a time (first of each step first) while the
 * sheet still fits on one page, so they are the first to go. Nothing that depends on an answer is ever dropped.
 * `reservedLines` keeps room for anything else the sheet prints, such as the mark on the tour's example.
 */
export function printPoints(plan: RecoveryPlan, reservedLines = 0): PrintChoice {
  const contactLines = plan.steps.reduce((n, s) => n + contactRows(s), 0);
  const sourceLines = Math.ceil(shortSources(plan.steps.flatMap((s) => s.sources)).join('; ').length / CHARS_PER_LINE) + 1;
  const fixed = 3 + plan.groups.length * 1.6 + plan.steps.length + contactLines + sourceLines + 3;

  const keep = new Map<string, Set<string>>(plan.steps.map((s) => [s.id, new Set(s.answerPoints)]));
  let budget = PAGE_LINES - fixed - reservedLines;
  for (const s of plan.steps) for (const p of keep.get(s.id) ?? []) budget -= pointLines(p);

  const generic = (s: PlanStep) => s.points.filter((p) => !s.answerPoints.includes(p));
  const maxRounds = Math.max(0, ...plan.steps.map((s) => generic(s).length));
  let omitted = false;
  for (let round = 0; round < maxRounds; round++) {
    for (const step of plan.steps) {
      const text = generic(step)[round];
      if (text === undefined) continue;
      if (budget < pointLines(text)) {
        omitted = true;
        continue;
      }
      keep.get(step.id)?.add(text);
      budget -= pointLines(text);
    }
  }
  const points = new Map<string, string[]>(
    plan.steps.map((s) => [s.id, s.points.filter((p) => keep.get(s.id)?.has(p))]),
  );
  return { points, omitted };
}

export type { PlanStep };
