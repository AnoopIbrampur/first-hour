import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { InputKind } from '@/lib/detector';
import { Button } from '@/components/Button';
import { Choice, ChoiceGroup } from '@/components/Choice';
import { CarefulIcon } from './icons';
import { DangerLine, DangerNotice, type DangerAnswer } from './Emergency';
import { SHOT_NOTICE_ID, ScreenshotInput } from './ScreenshotInput';
import { useScreenshot } from './useScreenshot';

export const KIND_COPY: Record<InputKind, { choice: string; label: string; hint: string; button: string }> = {
  message: {
    choice: 'A message or email',
    label: 'Paste the message here',
    hint: 'Include the whole message if you can, with any links.',
    button: 'Check this message',
  },
  call: {
    choice: 'A phone call or visit',
    label: 'Describe what the caller said and asked for',
    hint: 'Write what you remember. A few sentences is enough.',
    button: 'Check this call',
  },
};

const EMPTY_ERROR: Record<InputKind, string> = {
  message: 'Paste the message you want to check, then choose “Check this message”.',
  call: 'Describe the call or visit, then choose “Check this call”.',
};

interface Props {
  kind: InputKind;
  text: string;
  onKindChange: (kind: InputKind) => void;
  onTextChange: (text: string) => void;
  onSubmit: () => void;
  /** Goes up each time the page should put focus in the field. */
  focusSignal: number;
  busy: boolean;
  /** Set when checking itself failed. */
  failed?: boolean;
  danger?: DangerAnswer | null;
}

export function CheckForm({ kind, text, onKindChange, onTextChange, onSubmit, focusSignal, busy, failed, danger }: Props) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [emptyTries, setEmptyTries] = useState(0);
  const copy = KIND_COPY[kind];
  const [addedBelow, setAddedBelow] = useState(false);
  const shot = useScreenshot({
    onText: (read) => {
      const below = text.trim() !== '';
      setAddedBelow(below);
      onTextChange(below ? `${text.trimEnd()}\n\n${read}` : read);
    },
  });
  const reading = shot.state.phase === 'working';
  const showError = emptyTries > 0 && text.trim() === '';

  useEffect(() => {
    if (focusSignal > 0) area.current?.focus();
  }, [focusSignal]);

  useEffect(() => {
    if (emptyTries > 0) area.current?.focus();
  }, [emptyTries]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (text.trim() === '') {
      setEmptyTries((n) => n + 1);
      return;
    }
    setEmptyTries(0);
    onSubmit();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <ChoiceGroup legend={<span className="text-xl font-bold">What do you want to check?</span>}>
        {(['message', 'call'] as const).map((k) => (
          <Choice key={k} type="radio" name="kind" value={k} checked={kind === k} onChange={() => onKindChange(k)}>
            {KIND_COPY[k].choice}
          </Choice>
        ))}
      </ChoiceGroup>

      <div className="mt-8">
        <label htmlFor="check-text" className="mb-1 block text-xl font-bold">
          {copy.label}
        </label>
        <p id="check-hint" className="mb-3 text-ink-soft">
          {copy.hint}
        </p>
        {showError ? (
          <p id="check-error" className="mb-3 rounded-sheet border-l-4 border-caution bg-caution-tint p-3 font-bold text-ink">
            {EMPTY_ERROR[kind]}
          </p>
        ) : null}
        <textarea
          id="check-text"
          ref={area}
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          onPaste={(e) => {
            // Words on the clipboard win. A picture is used only when there are no words.
            const image = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'));
            if (image && e.clipboardData.getData('text/plain') === '') {
              e.preventDefault();
              void shot.start(image);
            }
          }}
          aria-describedby={[showError ? 'check-error' : '', 'check-hint', shot.state.phase === 'done' ? SHOT_NOTICE_ID : ''].filter(Boolean).join(' ')}
          aria-invalid={showError || undefined}
          rows={9}
          autoComplete="off"
          spellCheck={false}
          className="block min-h-60 w-full resize-y rounded-sheet border-2 border-edge bg-sheet p-3 text-xl text-ink"
        />
        <div data-slot="screenshot-input">
          <ScreenshotInput state={shot.state} previewUrl={shot.previewUrl} addedBelow={addedBelow} fieldRef={area} onFile={(f) => void shot.start(f)} onCancel={shot.cancel} />
        </div>
        <p className="mt-3 text-ink-soft">
          What you type or add stays in this browser. It is not sent anywhere and not saved.
        </p>
      </div>

      {failed ? (
        <div role="alert" className="space-y-3">
          <p className="flex items-start gap-3 rounded-sheet border-l-4 border-caution bg-caution-tint p-3 font-bold">
            <CarefulIcon size={24} />
            <span>Something went wrong and we could not check this. Try again, or ask someone you trust.</span>
          </p>
          {danger === 'yes' || danger === 'unsure' ? <DangerNotice answer={danger} /> : <DangerLine />}
        </div>
      ) : null}

      <Button type="submit" disabled={busy || reading} className="w-full sm:w-auto">
        {copy.button}
      </Button>
    </form>
  );
}
