import { useEffect, useRef, useState } from 'react';
import { DangerPanel, DangerQuestion } from '@/components/check/DangerQuestion';
import type { DangerAnswer } from '@/components/check/Emergency';
import { CheckForm } from '@/components/check/CheckForm';
import { ResultView } from '@/components/check/ResultView';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { rulesDetector } from '@/lib/detector';
import type { CheckResult, InputKind } from '@/lib/detector';

export default function Check() {
  const [kind, setKind] = useState<InputKind>('message');
  const [text, setText] = useState('');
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
