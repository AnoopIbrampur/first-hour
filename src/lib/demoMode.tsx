import { createContext, useCallback, useContext, type ReactNode } from 'react';

const DemoContext = createContext(false);

/** Wraps the pages of the tour. Everything inside shows the example and saves nothing. */
export function DemoProvider({ children }: { children: ReactNode }) {
  return <DemoContext.Provider value={true}>{children}</DemoContext.Provider>;
}

/** True only inside the tour. */
export function useDemo(): boolean {
  return useContext(DemoContext);
}

const TOUR_PATHS: Record<string, string> = {
  recover: '/demo/plan',
  check: '/demo/check',
  staff: '/demo/staff',
  'front-desk': '/demo/front-desk',
};

/**
 * The tour's address for a real address. Only whole path parts match, so `/recovery` and `/staffing`
 * stay as they are. What follows the first part (a sub-path, a query) is kept.
 */
export function tourPath(path: string): string {
  const match = /^\/([^/?#]+)/.exec(path);
  const target = match ? TOUR_PATHS[match[1]!] : undefined;
  return match && target ? target + path.slice(match[0].length) : path;
}

/** Returns a function for every hard-coded link and `navigate`. Outside the tour it changes nothing. */
export function usePaths(): (path: string) => string {
  const demo = useDemo();
  return useCallback((path: string) => (demo ? tourPath(path) : path), [demo]);
}
