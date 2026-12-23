import type { Answers } from '@/content/recovery';
import { maskSensitive } from '@/lib/privacy/mask';
import type { MaskKind } from '@/lib/privacy/mask';
import { EVENT_LABELS, PAYMENT_LABELS, WHEN_LABELS } from './labels';

export interface ReportFacts {
  whatHappened: string;
  whenHappened: string;
  howContacted: string;
  scammerName: string;
  scammerContact: string;
  amount: string;
  paymentDetails: string;
  moneyWentTo: string;
}

const BLANK = '____';

export function buildReportDraft(
  answers: Answers,
  facts: Partial<ReportFacts>,
): { text: string; masked: MaskKind[] } {
  const found = new Set<MaskKind>();
  const clean = (value: string | undefined): string => {
    const trimmed = (value ?? '').trim();
    if (!trimmed) return BLANK;
    const result = maskSensitive(trimmed);
    result.masked.forEach((k) => found.add(k));
    return result.text;
  };

  const sentMoney = answers.events.includes('sent_money');
  const eventList =
    answers.events.length > 0
      ? answers.events.map((e) => `- ${EVENT_LABELS[e]}`).join('\n')
      : '- ____';
  const when = facts.whenHappened?.trim() ? clean(facts.whenHappened) : WHEN_LABELS[answers.when];

  const sections: string[] = [
    'REPORT DRAFT',
    ['Who is reporting', 'Name of person making this report: ____', 'Reporting for (the person this happened to): ____', 'Phone or email for follow-up: ____'].join('\n'),
    ['What happened', clean(facts.whatHappened), '', 'What was done:', eventList].join('\n'),
    ['When it happened', when].join('\n'),
    ['How they contacted', clean(facts.howContacted)].join('\n'),
    ['Who they said they were', `Name or company they used: ${clean(facts.scammerName)}`, `Phone, email, website, or username: ${clean(facts.scammerContact)}`].join('\n'),
  ];

  if (sentMoney) {
    const methods = answers.payments.length > 0 ? answers.payments.map((p) => PAYMENT_LABELS[p]).join('; ') : BLANK;
    sections.push(
      [
        'Money',
        `Amount: ${clean(facts.amount)}`,
        `How it was paid: ${methods}`,
        `Payment details (date, company, last 4 digits only): ${clean(facts.paymentDetails)}`,
        `Where the money went: ${clean(facts.moneyWentTo)}`,
      ].join('\n'),
    );
  }

  sections.push(
    ['Evidence kept', 'Messages, screenshots, receipts, or call times saved: ____'].join('\n'),
    ['Steps already taken', 'Who has been called or told so far: ____'].join('\n'),
    'Review this draft, then copy it into the official report form. Nothing has been sent.',
  );

  return { text: sections.join('\n\n'), masked: [...found] };
}
