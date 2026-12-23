import { useRef, type ChangeEvent } from 'react';
import { Button } from '@/components/Button';
import type { ScreenshotState } from './useScreenshot';

interface Props {
  state: ScreenshotState;
  previewUrl: string | null;
  onFile: (file: File) => void;
  onCancel: () => void;
}

export function ScreenshotInput({ state, previewUrl, onFile, onCancel }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const working = state.phase === 'working';

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onFile(file);
  };

  return (
    <div className="mt-4 space-y-4">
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
        <img
          src={previewUrl}
          alt="The screenshot you added"
          className="max-h-48 max-w-full rounded-sheet border border-rule object-contain"
        />
      ) : null}

      {state.phase === 'working' ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <p role="status" className="font-bold">
            {state.stage === 'loading' ? 'Getting the reader ready…' : 'Reading the picture…'}
            <span aria-hidden="true"> {Math.round(state.fraction * 100)}%</span>
          </p>
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      ) : null}

      {state.phase === 'done' ? (
        <p role="status" className="rounded-sheet border-l-4 border-action bg-action-tint p-3 font-bold">
          Please read this over. Fix anything that looks wrong, then check it.
        </p>
      ) : null}

      {state.phase === 'error' ? (
        <p role="alert" className="rounded-sheet border-l-4 border-caution bg-caution-tint p-3 font-bold">
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
