import { CANNOT_JUDGE_MESSAGE, DEFAULT_VERIFY, nextStepFor, verifyFor } from './copy';
import { collect, MAX_CHARS } from './engine';
import { guessLanguage } from './language';
import { pickReasons, scoreHits } from './score';
import type { CheckInput, CheckResult, Detector, Hit, Limit, Reason } from './types';

function toReason(h: Hit): Reason {
  return {
    group: h.group,
    title: h.title,
    explanation: h.explanation,
    quote: h.quote,
    start: h.start,
    end: h.end,
    weight: h.weight,
  };
}

function check(input: CheckInput): CheckResult {
  let text = input.text ?? '';
  if (text.trim() === '') {
    return { status: 'cannot_judge', limit: 'empty', message: CANNOT_JUDGE_MESSAGE.empty, verify: DEFAULT_VERIFY, reasons: [], links: [] };
  }
  const limits: Limit[] = [];
  if (text.length > MAX_CHARS) {
    text = text.slice(0, MAX_CHARS);
    limits.push('too_long');
  }

  const { norm, hits, links } = collect(text, input.kind);
  const strong = hits.some((h) => h.weight >= 0.8);
  const words = (norm.text.match(/[a-z0-9']+/g) ?? []).length;

  const notEnglish = guessLanguage(text).notEnglish;
  if (notEnglish && !strong && links.length === 0) {
    return { status: 'cannot_judge', limit: 'not_english', message: CANNOT_JUDGE_MESSAGE.not_english, verify: DEFAULT_VERIFY, reasons: pickReasons(hits).map(toReason), links };
  }
  if (words < 4 && links.length === 0 && !strong) {
    return { status: 'cannot_judge', limit: 'too_short', message: CANNOT_JUDGE_MESSAGE.too_short, verify: DEFAULT_VERIFY, reasons: pickReasons(hits).map(toReason), links };
  }
  if (notEnglish) limits.push('not_english');

  const { level } = scoreHits(hits, norm.text);
  const reasons = level === 'none_found' ? [] : pickReasons(hits);
  return {
    status: 'judged',
    level,
    reasons: reasons.map(toReason),
    nextStep: nextStepFor(level, reasons[0], hits, norm.text, input.kind),
    verify: verifyFor(hits),
    links,
    limits,
  };
}

export const rulesDetector: Detector = { id: 'rules-v1', check };
