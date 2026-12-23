import { CALL_SCRIPTS, RECOVERY_STEPS } from '@/content/recovery';
import type {
  Answers,
  CallScript,
  OfficialContact,
  Phase,
  RecoveryStep,
  ScriptId,
  Source,
  StepCondition,
  StepKind,
} from '@/content/recovery';

export interface PlanStep {
  id: string;
  phase: Phase;
  kind: StepKind;
  action: string;
  reason: string;
  points: string[];
  /** Points that only appear for some answers, and `alwaysPrint` ones. Paper keeps these; generic points may be dropped. */
  answerPoints: string[];
  contacts: OfficialContact[];
  scriptId?: ScriptId;
  sources: Source[];
}

export type PhaseLabel = 'Right now' | 'Within the hour' | 'Today' | 'This week';

export interface PlanGroup {
  phase: Phase;
  label: PhaseLabel;
  steps: PlanStep[];
}

export interface RecoveryPlan {
  groups: PlanGroup[];
  steps: PlanStep[];
  scripts: CallScript[];
}

const PHASES: Phase[] = ['now', 'hour', 'today', 'week'];

export const PHASE_LABELS: Record<Phase, PhaseLabel> = {
  now: 'Right now',
  hour: 'Within the hour',
  today: 'Today',
  week: 'This week',
};

/** Payments only count when money was actually sent. */
function effectivePayments(answers: Answers) {
  return answers.events.includes('sent_money') ? answers.payments : [];
}

/** True when every part of the condition that is present matches. No condition always matches. */
export function matches(condition: StepCondition | undefined, answers: Answers): boolean {
  if (!condition) return true;
  const { safety, anyOf, unlessEvents, unlessWhen, helper } = condition;
  if (safety && !safety.includes(answers.safety)) return false;
  if (helper && !helper.includes(answers.helper)) return false;
  if (unlessWhen && unlessWhen.includes(answers.when)) return false;
  if (unlessEvents && unlessEvents.some((e) => answers.events.includes(e))) return false;
  if (anyOf) {
    const payments = effectivePayments(answers);
    const hitEvent = (anyOf.events ?? []).some((e) => answers.events.includes(e));
    const hitPayment = (anyOf.payments ?? []).some((p) => payments.includes(p));
    const hitUnknown =
      anyOf.unknownPayment === true && answers.events.includes('sent_money') && payments.length === 0;
    if (!hitEvent && !hitPayment && !hitUnknown) return false;
  }
  return true;
}

function addSources(target: Source[], extra: readonly Source[]): void {
  for (const s of extra) {
    if (!target.some((t) => t.sourceUrl === s.sourceUrl)) target.push(s);
  }
}

function toPlanStep(step: RecoveryStep, answers: Answers): PlanStep {
  const points: string[] = [];
  const answerPoints: string[] = [];
  const sources: Source[] = [];
  addSources(sources, step.sources);
  for (const point of step.points ?? []) {
    if (!matches(point.condition, answers)) continue;
    if (!points.includes(point.text)) points.push(point.text);
    if ((point.condition || point.alwaysPrint) && !answerPoints.includes(point.text)) answerPoints.push(point.text);
    if (point.source) addSources(sources, [point.source]);
  }
  const planStep: PlanStep = {
    id: step.id,
    phase: step.phase,
    kind: step.kind,
    action: step.action,
    reason: step.reason,
    points,
    answerPoints,
    contacts: [...(step.contacts ?? [])],
    sources,
  };
  if (step.scriptId) planStep.scriptId = step.scriptId;
  return planStep;
}

interface Ranked {
  step: PlanStep;
  rank: number;
  order: number;
}

/** Builds the ordered plan for these answers. Pure: nothing is mutated and no clock is read. */
export function buildPlan(answers: Answers, steps: readonly RecoveryStep[] = RECOVERY_STEPS): RecoveryPlan {
  const byId = new Map<string, Ranked>();
  const seen: Ranked[] = [];

  for (const step of steps) {
    if (!matches(step.condition, answers)) continue;
    const planStep = toPlanStep(step, answers);
    const rank = PHASES.indexOf(step.phase);
    const existing = byId.get(step.id);
    if (!existing) {
      const entry: Ranked = { step: planStep, rank, order: step.order };
      byId.set(step.id, entry);
      seen.push(entry);
      continue;
    }
    // Same id twice: keep one step, earliest position wins, points and sources are joined.
    for (const p of planStep.points) if (!existing.step.points.includes(p)) existing.step.points.push(p);
    for (const p of planStep.answerPoints) if (!existing.step.answerPoints.includes(p)) existing.step.answerPoints.push(p);
    addSources(existing.step.sources, planStep.sources);
    for (const c of planStep.contacts) {
      if (!existing.step.contacts.some((x) => x.label === c.label && x.phone === c.phone && x.url === c.url)) {
        existing.step.contacts.push(c);
      }
    }
    if (rank < existing.rank || (rank === existing.rank && step.order < existing.order)) {
      existing.rank = rank;
      existing.order = step.order;
      existing.step = { ...existing.step, phase: step.phase };
    }
  }

  const sorted = seen
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => a.entry.rank - b.entry.rank || a.entry.order - b.entry.order || a.index - b.index)
    .map(({ entry }) => entry.step);

  const groups: PlanGroup[] = [];
  for (const phase of PHASES) {
    const inPhase = sorted.filter((s) => s.phase === phase);
    if (inPhase.length > 0) groups.push({ phase, label: PHASE_LABELS[phase], steps: inPhase });
  }

  const flat = groups.flatMap((g) => g.steps);
  const scripts: CallScript[] = [];
  for (const s of flat) {
    if (s.scriptId && !scripts.some((x) => x.id === s.scriptId)) scripts.push(CALL_SCRIPTS[s.scriptId]);
  }
  return { groups, steps: flat, scripts };
}

/**
 * A short fingerprint of what a step tells the person to do: its points and contacts.
 * A tick is only kept while the fingerprint is the same as when it was made.
 */
export function stepSignature(step: PlanStep): string {
  const text = JSON.stringify([step.points, step.contacts.map((c) => [c.label, c.phone ?? '', c.url ?? ''])]);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}
