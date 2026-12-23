import { Button } from '@/components/Button';
import { DEMO, type CheckExample } from '@/content/demo';
import { STOP_WIDTH } from './TourBar';

/** Three example messages. The one whose words are in the form shows as picked. */
export function ExamplePicker({
  pickedId,
  onPick,
}: {
  pickedId: string | undefined;
  onPick: (example: CheckExample) => void;
}) {
  return (
    <section
      aria-label={DEMO.checkExamplesLabel}
      className={`mx-auto mb-4 w-full ${STOP_WIDTH.narrow} rounded-sheet bg-sheet p-4 sm:px-10 print:hidden`}
    >
      <p className="mb-3 font-bold">{DEMO.checkExamplesLabel}</p>
      <div className="flex flex-col gap-3">
        {DEMO.checkExamples.map((e) => {
          const picked = e.id === pickedId;
          return (
            <Button
              key={e.id}
              variant="secondary"
              aria-pressed={picked}
              className={`h-auto justify-start py-2 text-left leading-snug ${picked ? 'bg-action-tint' : ''}`}
              onClick={() => onPick(e)}
            >
              <span aria-hidden="true" className="mr-3 inline-block w-5 shrink-0">
                {picked ? '✓' : ''}
              </span>
              {e.label}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
