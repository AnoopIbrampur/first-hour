import type { ReactNode } from 'react';
import { DEMO } from '@/content/demo';
import { useDemo } from '@/lib/demoMode';

export function PageHeading({ children }: { children: ReactNode }) {
  const demo = useDemo();
  return (
    <h1 tabIndex={-1} className="mb-4 text-[1.875rem] sm:text-[2.375rem]">
      {/* In the tour, a screen reader and the tab title both say that this is an example. */}
      {demo ? <span className="sr-only">{DEMO.headingPrefix}</span> : null}
      {children}
    </h1>
  );
}
