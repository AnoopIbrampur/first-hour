import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@/components/Button';

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * A native dialog. The browser keeps focus inside it and Escape closes it.
 * Focus starts on the safe choice and goes back to the button that opened it.
 */
export function ConfirmDialog({ open, title, children, confirmLabel, cancelLabel, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      cancelRef.current?.focus();
    } else if (!open && d.open) {
      if (typeof d.close === 'function') d.close();
      else d.removeAttribute('open');
    }
  }, [open]);

  useEffect(() => {
    if (open) return;
    const el = opener.current;
    opener.current = null;
    // Give focus back unless the opener is gone, such as after a delete.
    if (el && el.isConnected) el.focus();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(32rem,calc(100%-1.5rem))] rounded-sheet border-2 border-ink bg-sheet p-6 text-ink backdrop:bg-ink/60"
    >
      <h2 id="confirm-title" className="mb-3 text-2xl">
        {title}
      </h2>
      <div className="mb-6 space-y-2">{children}</div>
      <div className="flex flex-col items-start gap-3 sm:flex-row">
        <Button variant="secondary" onClick={onConfirm}>
          {confirmLabel}
        </Button>
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-14 items-center justify-center rounded-sheet bg-action px-6 text-xl font-bold text-white hover:bg-ink"
        >
          {cancelLabel}
        </button>
      </div>
    </dialog>
  );
}
