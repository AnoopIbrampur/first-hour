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

describe('OCR_MESSAGES', () => {
  it('has a plain message for every code', () => {
    for (const m of Object.values(OCR_MESSAGES)) expect(m.length).toBeGreaterThan(20);
    expect(new OcrError('too_big').message).toBe(OCR_MESSAGES.too_big);
  });
});
