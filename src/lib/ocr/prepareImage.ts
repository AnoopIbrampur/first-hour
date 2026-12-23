import { OcrError } from './errors';

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_SIDE = 2000;
/** Pictures whose longest side is shorter than this are enlarged, up to MAX_UPSCALE times. */
export const MIN_SIDE = 1200;
export const MAX_UPSCALE = 3;

export function validateFile(file: Blob): void {
  if (!file.type.startsWith('image/')) throw new OcrError('not_image');
  if (file.size > MAX_BYTES) throw new OcrError('too_big');
}

/** Pure size rule: shrink huge images to MAX_SIDE, enlarge tiny ones toward MIN_SIDE. */
export function targetSize(width: number, height: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  let scale = 1;
  if (longest > MAX_SIDE) scale = MAX_SIDE / longest;
  else if (longest < MIN_SIDE) scale = Math.min(MAX_UPSCALE, MIN_SIDE / longest);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Decodes the image and returns a PNG blob at a size the reader handles well. */
export async function prepareImage(file: Blob): Promise<Blob> {
  validateFile(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new OcrError('unreadable');
  }
  try {
    if (bitmap.width < 1 || bitmap.height < 1) throw new OcrError('unreadable');
    const { width, height } = targetSize(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new OcrError('unreadable');
    // White underneath so transparent PNGs do not turn black.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new OcrError('unreadable');
    return blob;
  } finally {
    bitmap.close();
  }
}
