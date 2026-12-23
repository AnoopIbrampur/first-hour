import { useCallback, useEffect, useRef, useState } from 'react';

export type ScreenshotState =
  | { phase: 'idle' }
  | { phase: 'working'; stage: 'loading' | 'reading'; fraction: number }
  | { phase: 'done' }
  | { phase: 'error'; message: string };

interface Options {
  /** Receives the words read from the picture. */
  onText: (text: string) => void;
}

/**
 * Reads a screenshot in this browser. The reader loads only when a picture is chosen. Leaving the
 * page stops the reading and frees the preview.
 */
export function useScreenshot({ onText }: Options) {
  const [state, setState] = useState<ScreenshotState>({ phase: 'idle' });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  });

  const setUrl = useCallback((url: string | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = url;
    setPreviewUrl(url);
  }, []);

  useEffect(
    () => () => {
      abort.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    },
    [],
  );

  const start = useCallback(
    async (file: File) => {
      abort.current?.abort();
      const controller = new AbortController();
      abort.current = controller;
      setUrl(file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      setState({ phase: 'working', stage: 'loading', fraction: 0 });
      try {
        const { readScreenshot, OcrError, OCR_MESSAGES } = await import('@/lib/ocr');
        try {
          const { text } = await readScreenshot(file, {
            signal: controller.signal,
            onProgress: (p) => {
              if (!controller.signal.aborted) setState({ phase: 'working', stage: p.stage, fraction: p.fraction });
            },
          });
          if (controller.signal.aborted) return;
          onTextRef.current(text);
          setState({ phase: 'done' });
        } catch (e) {
          if (controller.signal.aborted && !(e instanceof OcrError && e.code !== 'cancelled')) {
            if (abort.current === controller) {
              setUrl(null);
              setState({ phase: 'idle' });
            }
            return;
          }
          if (abort.current !== controller) return;
          setUrl(null);
          const code = e instanceof OcrError ? e.code : 'unreadable';
          setState({ phase: 'error', message: OCR_MESSAGES[code] });
        }
      } catch {
        if (abort.current !== controller) return;
        setUrl(null);
        setState({ phase: 'error', message: 'The picture reader did not start. Reload the page and try again, or type the message in the box.' });
      }
    },
    [setUrl],
  );

  const cancel = useCallback(() => abort.current?.abort(), []);

  return { state, previewUrl, start, cancel };
}
