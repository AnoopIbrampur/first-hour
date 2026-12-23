import { describe, expect, it } from 'vitest';
import { OcrError } from './errors';
import { MAX_BYTES, MAX_SIDE, targetSize, validateFile } from './prepareImage';

describe('validateFile', () => {
  it('rejects non-images', () => {
    expect(() => validateFile(new Blob(['hi'], { type: 'text/plain' }))).toThrowError(OcrError);
    try {
      validateFile(new Blob(['hi'], { type: '' }));
    } catch (e) {
      expect((e as OcrError).code).toBe('not_image');
    }
  });
  it('rejects files over 10 MB', () => {
    const big = new Blob([new Uint8Array(MAX_BYTES + 1)], { type: 'image/png' });
    try {
      validateFile(big);
      expect.unreachable();
    } catch (e) {
      expect((e as OcrError).code).toBe('too_big');
    }
  });
  it('accepts a small image', () => {
    expect(() => validateFile(new Blob(['x'], { type: 'image/png' }))).not.toThrow();
  });
});

describe('targetSize', () => {
  it('shrinks huge images to the max side, keeping the ratio', () => {
    expect(targetSize(4000, 2000)).toEqual({ width: MAX_SIDE, height: 1000 });
  });
  it('enlarges tiny images, but not more than 3 times', () => {
    expect(targetSize(300, 200)).toEqual({ width: 900, height: 600 });
    expect(targetSize(800, 400)).toEqual({ width: 1200, height: 600 });
  });
  it('leaves medium images alone', () => {
    expect(targetSize(1500, 900)).toEqual({ width: 1500, height: 900 });
  });
});
