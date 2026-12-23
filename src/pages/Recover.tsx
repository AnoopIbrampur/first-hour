import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { PlanView } from '@/components/recovery/PlanView';
import { DEMO_ANSWERS } from '@/content/demo';
import { useDemo, usePaths } from '@/lib/demoMode';
import { QuestionScreen } from '@/components/recovery/QuestionScreen';
import { pageTitle } from '@/lib/pageTitle';
import {
  clearSession,
  emptySession,
  firstUnanswered,
  hasProgressToLose,
  loadSession,
  questionOrder,
  saveSession,
  toAnswers,
} from '@/lib/recovery/session';
import type { PartialAnswers, QuestionId, RecoverySession } from '@/lib/recovery/session';
import type { ReportFacts } from '@/lib/recovery/reportDraft';

type View = QuestionId | 'plan';

const VIEWS: View[] = ['safety', 'events', 'payments', 'when', 'helper', 'plan'];
const isView = (v: string | null): v is View => v !== null && (VIEWS as string[]).includes(v);

/** The tour starts from the example answers and keeps everything in memory. */
const exampleSession = (): RecoverySession => ({ ...emptySession(), answers: { ...DEMO_ANSWERS } });

export default function Recover() {
  // In the tour nothing is read from or written to the browser's storage.
  const demo = useDemo();
  const paths = usePaths();
  const [session, setSession] = useState<RecoverySession>(() => (demo ? exampleSession() : loadSession()));
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Set only when the person came from Home or the header to a finished plan. The redirect to
  // the plan drops the mark from history, so a reload or finishing the questions never shows it.
  const [cameFromEntry, setCameFromEntry] = useState(
    () =>
      !demo &&
      (location.state as { fromEntry?: boolean } | null)?.fromEntry === true &&
      toAnswers(loadSession().answers) !== null,
  );
  // Opening the page again from Home or the header while already here also counts.
  const [seenKey, setSeenKey] = useState(location.key);
  if (seenKey !== location.key) {
    setSeenKey(location.key);
    const mark = (location.state as { fromEntry?: boolean } | null)?.fromEntry === true;
    if (mark && !demo && toAnswers(session.answers) !== null) setCameFromEntry(true);
  }
  const step = params.get('step');
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (!demo) saveSession(session);
  }, [session, demo]);

  const { answers } = session;
  const order = questionOrder(answers);
  const next = firstUnanswered(answers);
  // The furthest place the person may be: the first question without an answer, or the plan.
  const furthest: number = next === 'plan' ? order.length : order.indexOf(next);
  // A plain /recover shows the plan once everything is answered, otherwise the first question.
  const requested: View = isView(step) ? step : next === 'plan' ? 'plan' : 'safety';
  const requestedIndex = requested === 'plan' ? order.length : order.indexOf(requested);
  const allowed = requestedIndex !== -1 && requestedIndex <= furthest;
  const view: View = allowed ? requested : next;

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const h1 = rootRef.current?.querySelector('h1');
    if (h1) {
      document.title = pageTitle(h1.textContent ?? '');
      h1.focus();
      window.scrollTo(0, 0);
    }
  }, [view, step]);

  const go = useCallback((to: View) => navigate(paths(`/recover?step=${to}`)), [navigate, paths]);

  const patchAnswers = (patch: PartialAnswers) => {
    const merged: PartialAnswers = { ...session.answers, ...patch };
    for (const key of Object.keys(merged) as (keyof PartialAnswers)[]) if (merged[key] === undefined) delete merged[key];
    setSession({ ...session, answers: merged });
    return merged;
  };

  // A link to a step that cannot be reached yet goes to the right place.
  if (!allowed && step !== null) return <Navigate to={paths(`/recover?step=${next}`)} replace />;
  if (step === null && view === 'plan') return <Navigate to={paths('/recover?step=plan')} replace />;

  const complete = toAnswers(answers);

  if (view === 'plan' && complete) {
    const startNew = () => {
      if (!demo) clearSession();
      setSession(emptySession());
      setCameFromEntry(false);
      navigate(paths('/recover?step=safety'));
    };
    return (
      <Sheet>
        <div ref={rootRef}>
          {cameFromEntry ? (
            <div
              role="group"
              aria-label="Plan from earlier"
              className="mb-6 flex flex-col items-start gap-3 rounded-sheet border-l-4 border-caution bg-caution-tint p-4"
            >
              <p className="font-bold">This plan was started earlier on this device.</p>
              <Button variant="secondary" onClick={startNew}>
                Start a new plan
              </Button>
            </div>
          ) : null}
          <PlanView
            answers={complete}
            done={session.done}
            sigs={session.sigs}
            facts={session.facts}
            needsConfirm={hasProgressToLose(session)}
            onToggle={(id, isDone, sig) =>
              setSession((s) => {
                const sigs = { ...s.sigs };
                if (isDone) sigs[id] = sig;
                else delete sigs[id];
                return {
                  ...s,
                  sigs,
                  done: isDone ? [...s.done.filter((d) => d !== id), id] : s.done.filter((d) => d !== id),
                };
              })
            }
            onFacts={(facts: Partial<ReportFacts>) => setSession((s) => ({ ...s, facts }))}
            onChange={() => go('safety')}
            onStartOver={startNew}
          />
        </div>
      </Sheet>
    );
  }

  const question = view as QuestionId;
  const position = order.indexOf(question) + 1;
  // Until the first two answers are known the count assumes the money question may come.
  const total = answers.events && !answers.events.includes('sent_money') ? 4 : 5;

  return (
    <Sheet>
      <div ref={rootRef}>
        <QuestionScreen
          key={question}
          id={question}
          answers={answers}
          position={position}
          total={total}
          onBack={() => {
            const prev = order[order.indexOf(question) - 1];
            if (prev) go(prev);
            else if (demo) {
              // Back from the first question returns to the example plan.
              if (toAnswers(answers) === null) setSession(exampleSession());
              go('plan');
            } else navigate('/');
          }}
          onContinue={(patch) => {
            const merged = patchAnswers(patch);
            // Going back to change an answer keeps the later answers, so move one step forward.
            const o = questionOrder(merged);
            const i = o.indexOf(question);
            go(o[i + 1] ?? 'plan');
          }}
        />
      </div>
    </Sheet>
  );
}
