import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { Sheet } from '@/components/Sheet';
import { PlanView } from '@/components/recovery/PlanView';
import { QuestionScreen } from '@/components/recovery/QuestionScreen';
import { pageTitle } from '@/lib/pageTitle';
import {
  clearSession,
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

export default function Recover() {
  const [session, setSession] = useState<RecoverySession>(loadSession);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const step = params.get('step');
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    saveSession(session);
  }, [session]);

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
  }, [view]);

  const go = useCallback((to: View) => navigate(`/recover?step=${to}`), [navigate]);

  const patchAnswers = (patch: PartialAnswers) => {
    const merged: PartialAnswers = { ...session.answers, ...patch };
    for (const key of Object.keys(merged) as (keyof PartialAnswers)[]) if (merged[key] === undefined) delete merged[key];
    setSession({ ...session, answers: merged });
    return merged;
  };

  // A link to a step that cannot be reached yet goes to the right place.
  if (!allowed && step !== null) return <Navigate to={`/recover?step=${next}`} replace />;
  if (step === null && view === 'plan') return <Navigate to="/recover?step=plan" replace />;

  const complete = toAnswers(answers);

  if (view === 'plan' && complete) {
    return (
      <Sheet>
        <div ref={rootRef}>
          <PlanView
            answers={complete}
            done={session.done}
            facts={session.facts}
            needsConfirm={hasProgressToLose(session)}
            onToggle={(id, isDone) =>
              setSession((s) => ({
                ...s,
                done: isDone ? [...s.done.filter((d) => d !== id), id] : s.done.filter((d) => d !== id),
              }))
            }
            onFacts={(facts: Partial<ReportFacts>) => setSession((s) => ({ ...s, facts }))}
            onChange={() => go('safety')}
            onStartOver={() => {
              clearSession();
              setSession({ answers: {}, done: [], facts: {} });
              navigate('/recover?step=safety');
            }}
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
            else navigate('/');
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
