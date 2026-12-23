import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router';
import { STORAGE_KEY, StoreError, type IncidentStore } from '@/lib/incidents/store';
import { localToday, type Incident } from '@/lib/incidents/types';

interface Message {
  text: string;
  /** The page the message belongs to. It is dropped when the person goes to another page. */
  at: string;
}

const NO_MESSAGE: Message = { text: '', at: '' };

export interface RunOptions {
  /** Move focus to the page heading when the change worked. */
  focus?: boolean;
}

interface StaffValue {
  store: IncidentStore;
  incidents: Incident[];
  loaded: boolean;
  /** The saved records could not be read. */
  loadError: StoreError | null;
  /** Saved entries that could not be read as reports. They are kept as they were. */
  unreadable: number;
  /** Local calendar date, YYYY-MM-DD. It follows the clock when the page comes back into view. */
  today: string;
  /** The status message for the page being shown. */
  message: string;
  problem: string;
  /** Reads the store again. With `sync`, the page shows the new list before this returns. */
  refresh: (options?: { sync?: boolean }) => Promise<Incident[]>;
  /** Runs a change, refreshes the list, and says what happened. Returns true when it worked. */
  run: (action: () => Promise<unknown>, done?: string, options?: RunOptions) => Promise<boolean>;
  /** Shows a status message on the current page, or on `at` once the person gets there. */
  say: (text: string, at?: string) => void;
  focusTitle: () => void;
  refreshToday: () => void;
}

const Context = createContext<StaffValue | null>(null);

export function useStaff(): StaffValue {
  const value = useContext(Context);
  if (!value) throw new Error('useStaff must be used inside StaffProvider');
  return value;
}

export function StaffProvider({ store, children }: { store: IncidentStore; children: ReactNode }) {
  const { pathname } = useLocation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<StoreError | null>(null);
  const [unreadable, setUnreadable] = useState(0);
  const [today, setToday] = useState(localToday);
  const [message, setMessage] = useState<Message>(NO_MESSAGE);
  const [problem, setProblem] = useState('');
  const [seenPath, setSeenPath] = useState(pathname);
  const alive = useRef(true);

  // Moving to another page clears the old status message and any old problem.
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (message.at !== pathname) setMessage(NO_MESSAGE);
    setProblem('');
  }

  const refresh = useCallback(
    async (options?: { sync?: boolean }): Promise<Incident[]> => {
      let list: Incident[] = [];
      let count = 0;
      let error: StoreError | null = null;
      try {
        const r = await store.load();
        list = r.incidents;
        count = r.unreadable;
      } catch (e) {
        error = e instanceof StoreError ? e : new StoreError('corrupt', 'The saved records could not be read.');
      }
      if (!alive.current) return list;
      const apply = () => {
        setIncidents(list);
        setUnreadable(count);
        setLoadError(error);
        setLoaded(true);
      };
      if (options?.sync) flushSync(apply);
      else apply();
      return list;
    },
    [store],
  );

  useEffect(() => {
    alive.current = true;
    // The first read. State is set when the promise settles, not inside the effect body.
    void Promise.resolve().then(() => refresh());
    return () => {
      alive.current = false;
    };
  }, [refresh]);

  // Another tab changed the records: show them. The clock may have moved on: use the new day.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === STORAGE_KEY) void refresh();
    };
    const onBack = () => {
      if (document.visibilityState !== 'hidden') setToday(localToday());
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onBack);
    document.addEventListener('visibilitychange', onBack);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onBack);
      document.removeEventListener('visibilitychange', onBack);
    };
  }, [refresh]);

  const refreshToday = useCallback(() => setToday(localToday()), []);

  const focusTitle = useCallback(() => {
    // Two frames: the page has drawn its new content by then.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => document.querySelector<HTMLElement>('main h1')?.focus()),
    );
  }, []);

  const say = useCallback((text: string, at?: string) => setMessage({ text, at: at ?? pathname }), [pathname]);

  const run = useCallback(
    async (action: () => Promise<unknown>, done?: string, options?: RunOptions) => {
      setProblem('');
      setMessage(NO_MESSAGE);
      try {
        await action();
      } catch (e) {
        setProblem(e instanceof StoreError ? e.message : 'Something went wrong. Nothing was changed.');
        await refresh();
        return false;
      }
      await refresh();
      if (done !== undefined) setMessage({ text: done, at: pathname });
      if (options?.focus) focusTitle();
      return true;
    },
    [refresh, pathname, focusTitle],
  );

  const value = useMemo<StaffValue>(
    () => ({
      store,
      incidents,
      loaded,
      loadError,
      unreadable,
      today,
      message: message.at === pathname ? message.text : '',
      problem,
      refresh,
      run,
      say,
      focusTitle,
      refreshToday,
    }),
    [store, incidents, loaded, loadError, unreadable, today, message, pathname, problem, refresh, run, say, focusTitle, refreshToday],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
