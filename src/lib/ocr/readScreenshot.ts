import { OcrError } from './errors';
import { prepareImage, validateFile } from './prepareImage';
import { tidyText } from './tidy';

export interface OcrProgress {
  stage: 'loading' | 'reading';
  fraction: number;
}

export interface ReadOptions {
  signal?: AbortSignal;
  onProgress?: (p: OcrProgress) => void;
}

/** Getting the reader ready may be slow on a poor connection. Reading starts its own clock. */
export const OCR_LOAD_TIMEOUT_MS = 120_000;
export const OCR_READ_TIMEOUT_MS = 60_000;

// tesseract.js reports these load steps in order, each from 0 to 1.
const LOAD_STEPS = ['loading tesseract core', 'loading language traineddata', 'initializing api'];

interface WorkerLike {
  recognize: (image: Blob) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
}

/**
 * Reads the words in a screenshot, entirely in this browser. The reader files come from this
 * site (`ocr/` under the base path). The worker is always shut down before this returns.
 */
export async function readScreenshot(file: Blob, opts: ReadOptions = {}): Promise<{ text: string }> {
  const { signal, onProgress } = opts;
  const throwIfAborted = () => {
    if (signal?.aborted) throw new OcrError('cancelled');
  };

  validateFile(file);
  throwIfAborted();
  onProgress?.({ stage: 'loading', fraction: 0 });
  const image = await prepareImage(file);
  throwIfAborted();

  let workerPromise: Promise<WorkerLike> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;

  try {
    let fail: (e: OcrError) => void = () => undefined;
    const stop = new Promise<never>((_, reject) => {
      fail = reject;
      onAbort = () => reject(new OcrError('cancelled'));
      signal?.addEventListener('abort', onAbort, { once: true });
    });
    stop.catch(() => undefined); // never an unhandled rejection if nothing is racing it any more
    const arm = (ms: number, code: 'timeout' | 'load_timeout') => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fail(new OcrError(code)), ms);
    };
    arm(OCR_LOAD_TIMEOUT_MS, 'load_timeout');

    const race = <T>(p: Promise<T>): Promise<T> => Promise.race([p, stop]);

    const base = import.meta.env.BASE_URL;
    const dir = `${new URL(base, window.location.href).pathname.replace(/\/?$/, '/')}ocr`;
    const { createWorker } = await race(import('tesseract.js').catch(() => {
      throw new OcrError('load_failed');
    }));

    let lastFraction = 0;
    const emit = (stage: OcrProgress['stage'], fraction: number) => {
      lastFraction = Math.max(lastFraction, Math.min(1, fraction));
      onProgress?.({ stage, fraction: lastFraction });
    };

    let reading = false;
    workerPromise = createWorker('eng', 1, {
      workerPath: `${dir}/worker.min.js`,
      corePath: dir,
      langPath: dir,
      workerBlobURL: false,
      cacheMethod: 'none',
      gzip: true,
      // tesseract.js never rejects createWorker when the language file or the core fails to
      // load. The failure arrives here instead. Before reading starts it is a load failure.
      errorHandler: () => {
        if (!reading) fail(new OcrError('load_failed'));
      },
      logger: (m) => {
        if (m.status === 'recognizing text') {
          emit('reading', m.progress);
          return;
        }
        const i = LOAD_STEPS.indexOf(m.status);
        if (i >= 0) {
          emit('loading', (i + m.progress) / LOAD_STEPS.length);
        }
      },
    }) as Promise<WorkerLike>;
    // If we stop waiting early, still shut the worker down when it arrives.
    workerPromise.catch(() => undefined);

    let worker: WorkerLike;
    try {
      worker = await race(workerPromise);
    } catch (e) {
      if (e instanceof OcrError) throw e;
      throw new OcrError('load_failed');
    }
    reading = true;
    arm(OCR_READ_TIMEOUT_MS, 'timeout');
    emit('reading', 0);

    let result: { data: { text: string } };
    try {
      result = await race(worker.recognize(image));
    } catch (e) {
      if (e instanceof OcrError) throw e;
      throw new OcrError('unreadable');
    }
    const text = tidyText(result.data.text);
    if (!/[\p{L}\p{N}]/u.test(text)) throw new OcrError('no_text');
    return { text };
  } finally {
    if (timer) clearTimeout(timer);
    if (onAbort) signal?.removeEventListener('abort', onAbort);
    if (workerPromise) {
      void workerPromise.then((w) => w.terminate()).catch(() => undefined);
    }
  }
}
