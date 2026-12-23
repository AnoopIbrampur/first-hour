import { describe, expect, it } from 'vitest';
import { OcrError } from './errors';
import { MAX_BYTES, MAX_DIM, MAX_PIXELS, targetSize, validateFile } from './prepareImage';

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
  it('leaves a 4000 by 2000 picture alone, because it is under the pixel limit', () => {
    expect(targetSize(4000, 2000)).toEqual({ width: 4000, height: 2000 });
  });
  it('keeps a long scrolling screenshot at full size', () => {
    expect(targetSize(1170, 8000)).toEqual({ width: 1170, height: 8000 });
  });
  it('shrinks a side over the limit, keeping the ratio', () => {
    expect(targetSize(1000, 16000)).toEqual({ width: 500, height: 8000 });
  });
  it('shrinks a picture with too many pixels', () => {
    const { width, height } = targetSize(6000, 6000);
    expect(width * height).toBeLessThanOrEqual(MAX_PIXELS);
    expect(Math.max(width, height)).toBeLessThanOrEqual(MAX_DIM);
    expect(width).toBe(height);
    expect(width).toBeGreaterThan(3400);
  });
  it('enlarges tiny images, but not more than 3 times', () => {
    expect(targetSize(300, 200)).toEqual({ width: 900, height: 600 });
    expect(targetSize(800, 400)).toEqual({ width: 1200, height: 600 });
  });
  it('leaves medium images alone', () => {
    expect(targetSize(1500, 900)).toEqual({ width: 1500, height: 900 });
  });
});
