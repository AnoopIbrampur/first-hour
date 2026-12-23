import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Link, Route, Routes } from 'react-router';
import { Button } from '@/components/Button';
import { ExamplePicker } from '@/components/demo/ExamplePicker';
import { TourBar } from '@/components/demo/TourBar';
import { TourNav } from '@/components/demo/TourNav';
import { PageHeading } from '@/components/PageHeading';
import { Sheet } from '@/components/Sheet';
import { DEMO, type CheckExample } from '@/content/demo';
import { DemoProvider } from '@/lib/demoMode';

// Each page of the tour is the real page, loaded only when its stop is opened.
const Recover = lazy(() => import('@/pages/Recover'));
const Check = lazy(() => import('@/pages/Check'));
const DemoStaff = lazy(() => import('@/pages/DemoStaff'));
const FrontDesk = lazy(() => import('@/pages/FrontDesk'));
const NotFound = lazy(() => import('@/pages/NotFound'));

function Start() {
  return (
    <Sheet>
      <PageHeading>{DEMO.title}</PageHeading>
      <p className="mb-4">{DEMO.intro}</p>
      <p className="mb-8 rounded-sheet border-l-4 border-action bg-action-tint p-4 font-bold">{DEMO.nothingSaved}</p>
      <h2 className="mb-2">{DEMO.storyHeading}</h2>
      <p className="mb-8">{DEMO.story}</p>
      <h2 className="mb-3">{DEMO.stopsHeading}</h2>
      <ol className="m-0 mb-8 list-decimal space-y-4 pl-8">
        {DEMO.stops.map((stop) => (
          <li key={stop.path}>
            <Link
              to={`/demo/${stop.path}`}
              className="inline-flex min-h-12 items-center text-xl font-bold text-action underline underline-offset-4"
            >
              {stop.title}
            </Link>
            <p className="m-0">{stop.summary}</p>
          </li>
        ))}
      </ol>
      <Button to={`/demo/${DEMO.stops[0]!.path}`}>{DEMO.startButton}</Button>
    </Sheet>
  );
}

/** One stop: the tour bar, the real page, and the buttons under it. Everything inside is in tour mode. */
function Stop({ index, wide = false, children }: { index: number; wide?: boolean; children: ReactNode }) {
  return (
    <DemoProvider>
      <TourBar index={index} wide={wide} />
      <Suspense fallback={<p>Loading…</p>}>{children}</Suspense>
      <TourNav index={index} wide={wide} />
    </DemoProvider>
  );
}

function CheckStop() {
  const first: CheckExample = DEMO.checkExamples[0]!;
  // A new object on every pick, so choosing the same example again puts its text back.
  const [fill, setFill] = useState({ kind: first.kind, text: first.text });
  // What the form holds now, so the picker shows an example only while its words are still there.
  const [typed, setTyped] = useState(first.text);
  const picked = DEMO.checkExamples.find((e) => e.text === typed);
  return (
    <DemoProvider>
      <TourBar index={1} wide={false} />
      <ExamplePicker
        pickedId={picked?.id}
        onPick={(e) => {
          setTyped(e.text);
          setFill({ kind: e.kind, text: e.text });
        }}
      />
      <Suspense fallback={<p>Loading…</p>}>
        <Check example={fill} onText={setTyped} />
      </Suspense>
      <TourNav index={1} wide={false} />
    </DemoProvider>
  );
}

export default function Demo() {
  return (
    <Routes>
      <Route index element={<Start />} />
      <Route
        path="plan"
        element={
          <Stop index={0}>
            <Recover />
          </Stop>
        }
      />
      <Route path="check" element={<CheckStop />} />
      <Route
        path="staff/*"
        element={
          <Stop index={2} wide>
            <DemoStaff />
          </Stop>
        }
      />
      <Route
        path="front-desk"
        element={
          <Stop index={3} wide>
            <FrontDesk />
          </Stop>
        }
      />
      <Route path="*" element={<Suspense fallback={<p>Loading…</p>}><NotFound /></Suspense>} />
    </Routes>
  );
}
