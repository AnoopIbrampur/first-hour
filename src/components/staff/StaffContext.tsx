import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StoreError, type IncidentStore } from '@/lib/incidents/store';
import { localDateString, type Incident } from '@/lib/incidents/types';

interface StaffValue {
  store: IncidentStore;
  incidents: Incident[];
  loaded: boolean;
  /** The saved records could not be read. */
  loadError: StoreError | null;
  /** Local calendar date, YYYY-MM-DD. */
  today: string;
  message: string;
  problem: string;
  /** Runs a change, refreshes the list, and says what happened. Returns true when it worked. */
  run: (action: () => Promise<unknown>, done?: string) => Promise<boolean>;
  say: (text: string) => void;
}

const Context = createContext<StaffValue | null>(null);

export function useStaff(): StaffValue {
  const value = useContext(Context);
  if (!value) throw new Error('useStaff must be used inside StaffProvider');
  return value;
}

export function StaffProvider({ store, children }: { store: IncidentStore; children: ReactNode }) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<StoreError | null>(null);
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const list = await store.list();
      if (!alive.current) return;
      setIncidents(list);
      setLoadError(null);
    } catch (e) {
      if (!alive.current) return;
      setIncidents([]);
      setLoadError(e instanceof StoreError ? e : new StoreError('corrupt', 'The saved records could not be read.'));
    }
    if (alive.current) setLoaded(true);
  }, [store]);

  useEffect(() => {
    alive.current = true;
    // The first read. State is set when the promise settles, not inside the effect body.
    void Promise.resolve().then(refresh);
    return () => {
      alive.current = false;
    };
  }, [refresh]);

  const run = useCallback(
    async (action: () => Promise<unknown>, done?: string) => {
      setProblem('');
      try {
        await action();
      } catch (e) {
        setProblem(e instanceof StoreError ? e.message : 'Something went wrong. Nothing was changed.');
        await refresh();
        return false;
      }
      await refresh();
      if (done !== undefined) setMessage(done);
      return true;
    },
    [refresh],
  );

  const value = useMemo<StaffValue>(
    () => ({
      store,
      incidents,
      loaded,
      loadError,
      today: localDateString(new Date()),
      message,
      problem,
      run,
      say: setMessage,
    }),
    [store, incidents, loaded, loadError, message, problem, run],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
