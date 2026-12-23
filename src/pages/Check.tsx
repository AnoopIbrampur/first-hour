import { useEffect, useRef, useState } from 'react';
import { CheckForm } from '@/components/check/CheckForm';
import { ResultView } from '@/components/check/ResultView';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { rulesDetector } from '@/lib/detector';
import type { CheckResult, InputKind } from '@/lib/detector';
import { describeMasked, maskSensitive } from '@/lib/privacy/mask';

interface Outcome {
  result: CheckResult;
  maskedNote: string;
}

export default function Check() {
  const [kind, setKind] = useState<InputKind>('message');
  const [text, setText] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [shown, setShown] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0);
  const [busy, setBusy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // Put focus on the result heading each time a result appears.
  useEffect(() => {
    if (shown > 0) heading.current?.focus();
  }, [shown]);

  const run = async () => {
    setBusy(true);
    try {
      // Numbers that look like cards, codes or passwords are hidden before anything reads the text.
      const masked = maskSensitive(text);
      const result = await rulesDetector.check({ text: masked.text, kind });
      setOutcome({ result, maskedNote: describeMasked(masked.masked) });
      setShown((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const back = (clear: boolean) => {
    if (clear) setText('');
    setOutcome(null);
    setFocusSignal((n) => n + 1);
  };

  return (
    <Sheet>
      <PageHeading>Check something suspicious</PageHeading>
      {outcome ? (
        <ResultView
          ref={heading}
          result={outcome.result}
          maskedNote={outcome.maskedNote}
          onEdit={() => back(false)}
          onReset={() => back(true)}
        />
      ) : (
        <CheckForm
          kind={kind}
          text={text}
          onKindChange={setKind}
          onTextChange={setText}
          onSubmit={() => void run()}
          focusSignal={focusSignal}
          busy={busy}
        />
      )}
    </Sheet>
  );
}
