import { Button } from '@/components/Button';
import { DEMO } from '@/content/demo';
import { STOP_WIDTH } from './TourBar';

const addressOf = (index: number) => `/demo/${DEMO.stops[index]!.path}`;

/** Under each page of the tour. Secondary buttons, because the page above has its own filled one. */
export function TourNav({ index, wide }: { index: number; wide: boolean }) {
  const last = index === DEMO.stops.length - 1;
  return (
    <nav
      aria-label="Tour steps"
      className={`mx-auto mt-6 w-full ${wide ? STOP_WIDTH.wide : STOP_WIDTH.narrow} print:hidden`}
    >
      {last ? <p className="mb-3 max-w-none rounded-sheet bg-sheet p-4 font-bold">{DEMO.lastStop}</p> : null}
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap">
        {last ? (
          <Button to="/communities" variant="secondary">
            {DEMO.communitiesButton}
          </Button>
        ) : (
          <Button to={addressOf(index + 1)} variant="secondary">
            {DEMO.nextLabel}: {DEMO.stops[index + 1]!.title}
          </Button>
        )}
        {index > 0 ? (
          <Button to={addressOf(index - 1)} variant="secondary">
            {DEMO.backLabel}
          </Button>
        ) : null}
        <Button to="/demo" variant="secondary">
          {DEMO.allStops}
        </Button>
      </div>
    </nav>
  );
}
