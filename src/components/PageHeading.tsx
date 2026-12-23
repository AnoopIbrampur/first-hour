import type { ReactNode } from 'react';

export function PageHeading({ children }: { children: ReactNode }) {
  return (
    <h1 tabIndex={-1} className="mb-4 text-[1.875rem] sm:text-[2.375rem]">
      {children}
    </h1>
  );
}
