import type { ReactNode } from 'react';

export function Sheet({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`mx-auto w-full ${wide ? 'max-w-[65rem]' : 'max-w-[47.5rem]'} rounded-sheet bg-sheet p-4 sm:p-10`}
    >
      {children}
    </div>
  );
}
