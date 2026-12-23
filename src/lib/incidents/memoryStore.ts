import type { Backend } from './store';
import type { Incident } from './types';

/** Keeps records only while the page is open. */
export function createMemoryBackend(): Backend {
  let list: Incident[] = [];
  const copy = (items: Incident[]) =>
    items.map((i) => ({ ...i, stepIds: [...i.stepIds], doneStepIds: [...i.doneStepIds] }));
  return {
    read: () => ({ incidents: copy(list), unreadable: [] }),
    write: (next) => {
      list = copy(next);
    },
    clear: () => {
      list = [];
    },
  };
}
