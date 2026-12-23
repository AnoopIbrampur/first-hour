import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { EventId, Helper, PaymentMethod, When } from '@/content/recovery';
import { Button } from '@/components/Button';
import { Choice, ChoiceGroup } from '@/components/Choice';
import { PageHeading } from '@/components/PageHeading';
import { EVENT_LABELS, HELPER_LABELS, PAYMENT_LABELS, WHEN_LABELS } from '@/lib/recovery/labels';
import type { PartialAnswers, QuestionId } from '@/lib/recovery/session';
import { InfoIcon, PhoneIcon } from './icons';

const NONE = 'none';

interface Option {
  value: string;
  label: string;
}

interface QuestionConfig {
  legend: string;
  hint?: string;
  type: 'radio' | 'checkbox';
  options: Option[];
  /** A checkbox that clears the others, such as "None of these". */
  clearsOthers?: Option;
  error: string;
}

const entries = <T extends string>(labels: Record<T, string>): Option[] =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

const QUESTIONS: Record<QuestionId, QuestionConfig> = {
  safety: {
    legend: 'Is anyone in danger, or still in contact with the scammer?',
    type: 'radio',
    options: [
      { value: 'danger', label: 'Someone is in danger or being threatened' },
      { value: 'in_contact', label: 'They are on the phone or online with the scammer now' },
      { value: 'neither', label: 'Neither' },
    ],
    error: 'Choose one answer to go on.',
  },
  events: {
    legend: 'What happened?',
    hint: 'Choose all that apply',
    type: 'checkbox',
    options: entries(EVENT_LABELS),
    clearsOthers: { value: NONE, label: 'None of these, or not sure' },
    error: 'Choose at least one answer, or choose “None of these, or not sure”.',
  },
  payments: {
    legend: 'How was the money sent?',
    hint: 'Choose all that apply',
    type: 'checkbox',
    options: entries(PAYMENT_LABELS),
    clearsOthers: { value: NONE, label: 'Not sure' },
    error: 'Choose at least one way the money was sent, or choose “Not sure”.',
  },
  when: {
    legend: 'When did it happen?',
    type: 'radio',
    options: entries(WHEN_LABELS),
    error: 'Choose one answer to go on.',
  },
  helper: {
    legend: 'Who is using this page?',
    type: 'radio',
    options: entries(HELPER_LABELS),
    error: 'Choose one answer to go on.',
  },
};

function initial(id: QuestionId, answers: PartialAnswers): string[] {
  switch (id) {
    case 'safety':
      return answers.safety ? [answers.safety] : [];
    case 'events':
      return answers.events ? (answers.events.length > 0 ? answers.events : [NONE]) : [];
    case 'payments':
      return answers.payments ? (answers.payments.length > 0 ? answers.payments : [NONE]) : [];
    case 'when':
      return answers.when ? [answers.when] : [];
    case 'helper':
      return answers.helper ? [answers.helper] : [];
  }
}

function toPatch(id: QuestionId, selected: string[]): PartialAnswers {
  const none = selected.includes(NONE);
  switch (id) {
    case 'safety':
      return { safety: selected[0] as 'danger' | 'in_contact' | 'neither' };
    case 'events': {
      const events = none ? [] : (selected as EventId[]);
      // The money question only exists after "Sent money", so forget old payment answers otherwise.
      return events.includes('sent_money') ? { events } : { events, payments: undefined };
    }
    case 'payments':
      return { payments: none ? [] : (selected as PaymentMethod[]) };
    case 'when':
      return { when: selected[0] as When };
    case 'helper':
      return { helper: selected[0] as Helper };
  }
}

interface Props {
  id: QuestionId;
  answers: PartialAnswers;
  position: number;
  total: number;
  onContinue: (patch: PartialAnswers) => void;
  onBack: () => void;
}

export function QuestionScreen({ id, answers, position, total, onContinue, onBack }: Props) {
  const config = QUESTIONS[id];
  const [selected, setSelected] = useState<string[]>(() => initial(id, answers));
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (attempt > 0) errorRef.current?.focus();
  }, [attempt]);

  const change = (value: string, checked: boolean) => {
    setError(false);
    if (config.type === 'radio') {
      setSelected([value]);
    } else if (value === NONE) {
      setSelected(checked ? [NONE] : []);
    } else {
      setSelected((prev) => {
        const rest = prev.filter((v) => v !== NONE && v !== value);
        return checked ? [...rest, value] : rest;
      });
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (selected.length === 0) {
      setError(true);
      setAttempt((n) => n + 1);
      return;
    }
    onContinue(toPatch(id, selected));
  };

  const rows = config.clearsOthers ? [...config.options, config.clearsOthers] : config.options;

  return (
    <form onSubmit={submit} noValidate>
      <p className="mb-2 text-lg text-ink-soft">
        Question {position} of {total}
      </p>
      <ChoiceGroup
        legend={<PageHeading>{config.legend}</PageHeading>}
        hint={config.hint}
        describedBy={error ? 'question-error' : undefined}
      >
        {rows.map((o) => (
          <Choice
            key={o.value}
            type={config.type}
            name={id}
            value={o.value}
            checked={selected.includes(o.value)}
            onChange={(checked) => change(o.value, checked)}
          >
            {o.label}
          </Choice>
        ))}
      </ChoiceGroup>

      {id === 'safety' && selected[0] === 'danger' ? (
        <div role="alert" className="mt-6 flex gap-4 rounded-sheet border-l-4 border-urgent bg-urgent-tint p-4 text-urgent">
          <PhoneIcon />
          <div className="space-y-3 text-ink">
            <p className="text-2xl font-bold text-urgent">Call 911 now.</p>
            <a
              href="tel:911"
              className="inline-flex min-h-12 items-center rounded-sheet bg-urgent px-6 text-xl font-bold text-white no-underline"
            >
              Call 911
            </a>
            <p>Come back to this page when everyone is safe.</p>
          </div>
        </div>
      ) : null}
      {id === 'safety' && selected[0] === 'in_contact' ? (
        <div role="alert" className="mt-6 flex gap-4 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 text-caution">
          <InfoIcon />
          <p className="text-2xl font-bold text-ink">Hang up now. You do not have to explain.</p>
        </div>
      ) : null}

      {error ? (
        <p
          id="question-error"
          ref={errorRef}
          tabIndex={-1}
          className="mt-6 rounded-sheet border-l-4 border-caution bg-caution-tint p-4 font-bold text-ink"
        >
          {config.error}
        </p>
      ) : null}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button type="submit">Continue</Button>
        <Button variant="secondary" onClick={onBack}>
          Back
        </Button>
      </div>
    </form>
  );
}
