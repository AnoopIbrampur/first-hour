import { useEffect, useRef, useState } from 'react';
import { DangerPanel, DangerQuestion } from '@/components/check/DangerQuestion';
import type { DangerAnswer } from '@/components/check/Emergency';
import { CheckForm } from '@/components/check/CheckForm';
import { ResultView } from '@/components/check/ResultView';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { rulesDetector } from '@/lib/detector';
import type { CheckResult, InputKind } from '@/lib/detector';

/** In the tour: the example to put in the form, and a way to learn what the form holds. */
export interface ExampleText {
  kind: InputKind;
  text: string;
}

interface CheckProps {
  /** A new object each time the visitor picks an example, so picking the same one again starts it over. */
  example?: ExampleText;
  /** Called when the visitor changes the text themselves, or clears it. */
  onText?: (text: string) => void;
}

export default function Check({ example, onText }: CheckProps) {
  const [kind, setKind] = useState<InputKind>(example?.kind ?? 'message');
  const [text, setTextState] = useState(example?.text ?? '');
  const setText = (value: string) => {
    setTextState(value);
    onText?.(value);
  };
  const [outcome, setOutcome] = useState<CheckResult | null>(null);
  const [shown, setShown] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  // Asked again each visit. Kept in memory only, never stored or sent.
  const [danger, setDanger] = useState<DangerAnswer | null>(null);
  const [stage, setStage] = useState<'ask' | 'alert' | 'form'>('ask');
  const questionHeading = useRef<HTMLHeadingElement>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const formBox = useRef<HTMLDivElement>(null);
  // Goes up when focus should move to the start of the form (after the question), or to the question.
  const [formEntry, setFormEntry] = useState(0);
  const [askEntry, setAskEntry] = useState(0);

  useEffect(() => {
    if (formEntry > 0) formBox.current?.querySelector<HTMLInputElement>('input[name="kind"]:checked')?.focus();
  }, [formEntry]);
  useEffect(() => {
    if (askEntry > 0) questionHeading.current?.focus();
  }, [askEntry]);
  useEffect(() => {
    if (stage === 'alert') panelHeading.current?.focus();
  }, [stage]);

  // Picking another example fills the form and drops the old result. The danger question still comes
  // first, unless the visitor has already been past it.
  const [seenExample, setSeenExample] = useState(example);
  if (example !== seenExample) {
    setSeenExample(example);
    if (example) {
      setKind(example.kind);
      setTextState(example.text);
      setOutcome(null);
      setFailed(false);
      if (stage === 'form' || outcome) setStage('form');
    }
  }

  const answer = (a: DangerAnswer) => {
    setDanger(a);
    if (a === 'no') {
      setStage('form');
      setFormEntry((n) => n + 1);
    } else {
      setStage('alert');
    }
  };

  // Put focus on the result heading each time a result appears.
  useEffect(() => {
    if (shown > 0) heading.current?.focus();
  }, [shown]);

  const run = async () => {
    setBusy(true);
    setFailed(false);
    try {
      // The person's own words go in unchanged, so every quote is exactly what they wrote.
      setOutcome(await rulesDetector.check({ text, kind }));
      setShown((n) => n + 1);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const back = (clear: boolean) => {
    if (clear) {
      setText('');
      setOutcome(null);
      setFailed(false);
      setDanger(null);
      setStage('ask');
      setAskEntry((n) => n + 1);
      return;
    }
    setOutcome(null);
    setFocusSignal((n) => n + 1);
  };

  return (
    <Sheet>
      <PageHeading>Check something suspicious</PageHeading>
      {outcome ? (
        <ResultView
          ref={heading}
          result={outcome}
          danger={danger}
          onEdit={() => back(false)}
          onReset={() => back(true)}
        />
      ) : stage === 'ask' ? (
        <DangerQuestion ref={questionHeading} onAnswer={answer} />
      ) : stage === 'alert' && (danger === 'yes' || danger === 'unsure') ? (
        <DangerPanel
          ref={panelHeading}
          answer={danger}
          onContinue={() => {
            setStage('form');
            setFormEntry((n) => n + 1);
          }}
          onBack={() => {
            setStage('ask');
            setAskEntry((n) => n + 1);
          }}
        />
      ) : (
        <div ref={formBox}>
          <CheckForm
            kind={kind}
            text={text}
            onKindChange={setKind}
            onTextChange={setText}
            onSubmit={() => void run()}
            focusSignal={focusSignal}
            busy={busy}
            failed={failed}
            danger={danger}
          />
        </div>
      )}
    </Sheet>
  );
}
