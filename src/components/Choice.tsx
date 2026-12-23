import type { ReactNode } from 'react';

interface ChoiceProps {
  type: 'radio' | 'checkbox';
  name: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

/** One full-width answer row. The whole row is the tap target. */
export function Choice({ type, name, value, checked, onChange, children }: ChoiceProps) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-4 rounded-sheet border-2 border-rule px-4 py-3 text-xl has-[:checked]:border-action has-[:checked]:bg-action-tint">
      <input
        type={type}
        name={name}
        value={value}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-7 shrink-0 accent-action"
      />
      <span>{children}</span>
    </label>
  );
}

interface ChoiceGroupProps {
  /** The legend holds the page heading, so a screen reader reads the question with the group. */
  legend: ReactNode;
  hint?: string;
  describedBy?: string;
  children: ReactNode;
}

export function ChoiceGroup({ legend, hint, describedBy, children }: ChoiceGroupProps) {
  return (
    <fieldset aria-describedby={describedBy} className="m-0 min-w-0 border-0 p-0">
      <legend className="mb-3 w-full p-0">{legend}</legend>
      {hint ? <p className="mb-4 text-ink-soft">{hint}</p> : null}
      <div className="flex flex-col gap-3">{children}</div>
    </fieldset>
  );
}
