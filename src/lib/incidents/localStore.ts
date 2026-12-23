import { STORAGE_KEY, StoreError, parsePayload, serializePayload } from './store';
import type { Backend } from './store';

/**
 * The browser's localStorage, or undefined when the browser will not even let us read it.
 * A full browser can still be read, so it keeps this backend and reports write errors.
 */
function storage(): Storage | undefined {
  try {
    const s = window.localStorage;
    s.getItem(STORAGE_KEY);
    return s;
  } catch {
    return undefined;
  }
}

function isQuota(e: unknown): boolean {
  return (
    e instanceof DOMException &&
    (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014)
  );
}

/** Saves in localStorage as one versioned payload. Returns undefined when the browser blocks access. */
export function createLocalBackend(): Backend | undefined {
  const s = storage();
  if (!s) return undefined;
  return {
    read() {
      let raw: string | null;
      try {
        raw = s.getItem(STORAGE_KEY);
      } catch {
        throw new StoreError('unavailable', 'This browser would not let the page read its saved records.');
      }
      return parsePayload(raw);
    },
    write(list, unreadable) {
      try {
        s.setItem(STORAGE_KEY, serializePayload(list, unreadable));
      } catch (e) {
        if (isQuota(e)) {
          throw new StoreError('quota', 'This browser has no room left to save. Nothing new was saved.');
        }
        throw new StoreError('unavailable', 'This browser would not save the record.');
      }
    },
    clear() {
      try {
        s.removeItem(STORAGE_KEY);
        if (s.getItem(STORAGE_KEY) !== null) throw new Error('still there');
      } catch {
        throw new StoreError('unavailable', 'This browser would not delete the saved records. They are still here.');
      }
    },
  };
}
