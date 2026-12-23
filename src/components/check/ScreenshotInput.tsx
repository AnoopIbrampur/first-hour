import { useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react';
import { CarefulIcon, InfoCircleIcon } from './icons';
import type { ScreenshotState } from './useScreenshot';

/** The id the text box points to while the notice about the picture is showing. */
export const SHOT_NOTICE_ID = 'shot-notice';

interface Props {
  state: ScreenshotState;
  previewUrl: string | null;
  /** The words were put below text that was already there. */
  addedBelow: boolean;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  onFile: (file: File) => void;
  onCancel: () => void;
}

export function ScreenshotInput({ state, previewUrl, addedBelow, fieldRef, onFile, onCancel }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const previous = useRef(state.phase);
  const [scrolls, setScrolls] = useState(false);
  const working = state.phase === 'working';
  const done = state.phase === 'done';

  // Focus follows what happened, after the new content is on the page.
  useEffect(() => {
    const was = previous.current;
    previous.current = state.phase;
    if (was === state.phase) return;
    if (state.phase === 'working') cancelButton.current?.focus();
    else if (state.phase === 'done') fieldRef.current?.focus();
    else if (was === 'working') input.current?.focus();
  }, [state.phase, fieldRef]);

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onFile(file);
  };

  const notice = working
    ? state.stage === 'loading'
      ? 'Getting the reader ready…'
      : 'Reading the picture…'
    : done
      ? `${addedBelow ? 'The words from the picture were added below what you had. ' : ''}Please read this over. Fix anything that looks wrong, then check it.`
      : '';

  return (
    <div className="mt-4">
      <div>
        <label className="relative inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-sheet border-2 border-action bg-sheet px-6 py-2 text-center text-xl font-bold leading-snug text-action focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-action hover:bg-action-tint has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 sm:w-auto">
          <input
            ref={input}
            type="file"
            accept="image/*"
            onChange={change}
            disabled={working}
            className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          Add a screenshot
        </label>
        <p className="mt-2 text-ink-soft">Or paste a picture into the box. We read the words on it in this browser.</p>
      </div>

      {previewUrl ? (
        <div
          // A tall picture scrolls inside this box, which then needs a name and the keyboard.
          {...(scrolls ? { role: 'region', 'aria-label': 'The picture you added. It scrolls.', tabIndex: 0 } : {})}
          className={
            done
              ? 'mt-4 max-h-[70vh] overflow-auto rounded-sheet border border-rule'
              : 'mt-4 max-h-48 w-fit max-w-full overflow-hidden rounded-sheet border border-rule'
          }
        >
          <img
            src={previewUrl}
            alt="The screenshot you added"
            onLoad={(e) => {
              const box = e.currentTarget.parentElement;
              setScrolls(!!box && box.scrollHeight > box.clientHeight + 1);
            }}
            className={done ? 'block w-full' : 'block max-h-48 max-w-full object-contain'}
          />
        </div>
      ) : null}

      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center ${notice ? 'mt-4' : ''}`}>
        {/* Always on the page, so a screen reader announces each change of text. */}
        <p
          role="status"
          id={SHOT_NOTICE_ID}
          className={
            done
              ? 'flex items-start gap-3 rounded-sheet border-l-4 border-action bg-action-tint p-3 font-bold'
              : 'font-bold'
          }
        >
          {notice ? (
            <>
              {done ? <InfoCircleIcon size={24} /> : null}
              <span>
                {notice}
                {working ? <span aria-hidden="true"> {Math.round(state.fraction * 100)}%</span> : null}
              </span>
            </>
          ) : null}
        </p>
        {working ? (
          <button
            ref={cancelButton}
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-12 items-center justify-center rounded-sheet border-2 border-action bg-sheet px-6 text-xl font-bold text-action hover:bg-action-tint"
          >
            Cancel
          </button>
        ) : null}
      </div>

      {state.phase === 'error' ? (
        <p role="alert" className="mt-4 flex items-start gap-3 rounded-sheet border-l-4 border-caution bg-caution-tint p-3 font-bold">
          <CarefulIcon size={24} />
          <span>{state.message}</span>
        </p>
      ) : null}
    </div>
  );
}
