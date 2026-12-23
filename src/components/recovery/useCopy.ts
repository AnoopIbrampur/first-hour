import { useCallback, useState } from 'react';

function fallbackCopy(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/** Copies text and keeps a plain message to announce in a role="status" region. */
export function useCopy() {
  const [message, setMessage] = useState('');

  const copy = useCallback(async (text: string, failure: string) => {
    // Clear first so a repeated copy is announced again.
    setMessage('');
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) ok = fallbackCopy(text);
    await new Promise((resolve) => setTimeout(resolve, 80));
    setMessage(ok ? 'Copied' : failure);
  }, []);

  return { message, copy, clear: () => setMessage('') };
}
