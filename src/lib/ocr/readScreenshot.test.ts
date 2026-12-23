import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OCR_MESSAGES, OcrError } from './errors';

const terminate = vi.fn(() => Promise.resolve());
const recognize = vi.fn();
const createWorker = vi.fn();

vi.mock('tesseract.js', () => ({ createWorker: (...a: unknown[]) => createWorker(...a) }));
vi.mock('./prepareImage', async (orig) => ({
  ...(await orig<typeof import('./prepareImage')>()),
  prepareImage: vi.fn(() => Promise.resolve(new Blob(['png'], { type: 'image/png' }))),
}));

import { readScreenshot } from './readScreenshot';

const png = () => new Blob(['x'], { type: 'image/png' });
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  createWorker.mockImplementation(() => Promise.resolve({ recognize, terminate }));
  recognize.mockResolvedValue({ data: { text: 'Hello\nworld' } });
});

async function codeOf(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return (e as OcrError).code;
  }
  return 'none';
}

describe('readScreenshot', () => {
  it('reads text, uses same-origin paths, and terminates the worker', async () => {
    const progress = vi.fn();
    const out = await readScreenshot(png(), { onProgress: progress });
    expect(out.text).toBe('Hello world');
    const opts = createWorker.mock.calls[0]?.[2] as Record<string, unknown>;
    expect(opts.workerBlobURL).toBe(false);
    expect(opts.cacheMethod).toBe('none');
    for (const k of ['workerPath', 'corePath', 'langPath']) {
      expect(String(opts[k])).toMatch(/^\/(?:.*\/)?ocr(\/|$)/);
    }
    await flush();
    expect(terminate).toHaveBeenCalledTimes(1);
    expect(progress).toHaveBeenCalled();
  });

  it('rejects non-images before loading anything', async () => {
    expect(await codeOf(readScreenshot(new Blob(['a'], { type: 'text/plain' })))).toBe('not_image');
    expect(createWorker).not.toHaveBeenCalled();
  });

  it('reports no_text and still terminates', async () => {
    recognize.mockResolvedValue({ data: { text: ' \n ~ \n' } });
    expect(await codeOf(readScreenshot(png()))).toBe('no_text');
    await flush();
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it('reports load_failed when the worker cannot start', async () => {
    createWorker.mockRejectedValue(new Error('404'));
    expect(await codeOf(readScreenshot(png()))).toBe('load_failed');
  });

  it('cancels on abort and terminates', async () => {
    recognize.mockReturnValue(new Promise(() => undefined));
    const ac = new AbortController();
    const p = readScreenshot(png(), { signal: ac.signal });
    await flush();
    ac.abort();
    expect(await codeOf(p)).toBe('cancelled');
    await flush();
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it('cancels at once if already aborted', async () => {
    const ac = new AbortController();
    ac.abort();
    expect(await codeOf(readScreenshot(png(), { signal: ac.signal }))).toBe('cancelled');
    expect(createWorker).not.toHaveBeenCalled();
  });

  it('times out after 60 seconds and terminates', async () => {
    vi.useFakeTimers();
    recognize.mockReturnValue(new Promise(() => undefined));
    const p = codeOf(readScreenshot(png()));
    await vi.advanceTimersByTimeAsync(60_001);
    expect(await p).toBe('timeout');
    await vi.advanceTimersByTimeAsync(10);
    expect(terminate).toHaveBeenCalledTimes(1);
  });
});

describe('load problems', () => {
  it('rejects at once with load_failed when the language file fails (errorHandler)', async () => {
    createWorker.mockImplementation((_l: string, _o: number, opts: { errorHandler: (e: unknown) => void }) => {
      // tesseract.js 7 never settles createWorker here. It only calls errorHandler.
      queueMicrotask(() => opts.errorHandler('Network error while fetching eng.traineddata.gz'));
      return new Promise(() => undefined);
    });
    expect(await codeOf(readScreenshot(png()))).toBe('load_failed');
  });

  it('shuts the worker down if its handle arrives after we gave up', async () => {
    let arrive: (w: unknown) => void = () => undefined;
    createWorker.mockImplementation((_l: string, _o: number, opts: { errorHandler: (e: unknown) => void }) => {
      queueMicrotask(() => opts.errorHandler('boom'));
      return new Promise((r) => (arrive = r));
    });
    expect(await codeOf(readScreenshot(png()))).toBe('load_failed');
    arrive({ recognize, terminate });
    await flush();
    expect(terminate).toHaveBeenCalledTimes(1);
  });

  it('does not treat a failure during reading as a load failure', async () => {
    createWorker.mockImplementation((_l: string, _o: number, opts: { errorHandler: (e: unknown) => void }) => {
      recognize.mockImplementation(() => {
        opts.errorHandler('bad image');
        return Promise.reject(new Error('bad image'));
      });
      return Promise.resolve({ recognize, terminate });
    });
    expect(await codeOf(readScreenshot(png()))).toBe('unreadable');
  });

  it('gives loading 120 seconds, with its own message', async () => {
    vi.useFakeTimers();
    createWorker.mockReturnValue(new Promise(() => undefined));
    const p = codeOf(readScreenshot(png()));
    await vi.advanceTimersByTimeAsync(119_000);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await p).toBe('load_timeout');
    expect(OCR_MESSAGES.load_timeout).toMatch(/taking too long to load/);
    expect(OCR_MESSAGES.load_timeout).toMatch(/Check your internet/);
  });

  it('starts the 60 second reading clock when reading begins, not at the start', async () => {
    vi.useFakeTimers();
    createWorker.mockImplementation(
      () => new Promise((r) => setTimeout(() => r({ recognize, terminate }), 100_000)),
    );
    recognize.mockReturnValue(new Promise(() => undefined));
    const p = codeOf(readScreenshot(png()));
    await vi.advanceTimersByTimeAsync(100_000);
    await vi.advanceTimersByTimeAsync(59_000);
    let settled = false;
    void p.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await p).toBe('timeout');
  });
});

describe('OCR_MESSAGES', () => {
  it('has a plain message for every code', () => {
    for (const m of Object.values(OCR_MESSAGES)) expect(m.length).toBeGreaterThan(20);
    expect(new OcrError('too_big').message).toBe(OCR_MESSAGES.too_big);
  });
});
