export type OcrErrorCode =
  | 'not_image'
  | 'too_big'
  | 'unreadable'
  | 'no_text'
  | 'load_failed'
  | 'timeout'
  | 'load_timeout'
  | 'cancelled';

export class OcrError extends Error {
  readonly code: OcrErrorCode;

  constructor(code: OcrErrorCode, message?: string) {
    super(message ?? OCR_MESSAGES[code]);
    this.name = 'OcrError';
    this.code = code;
  }
}

export const OCR_MESSAGES: Record<OcrErrorCode, string> = {
  not_image: 'That file is not a picture. Choose a screenshot or photo, or type the message in the box.',
  too_big: 'That picture is too large (over 10 MB). Choose a smaller one, or type the message in the box.',
  unreadable:
    'We could not open that picture. Take a screenshot of the message and try that, or type the message in the box.',
  no_text:
    'We could not find any words in that picture. Try a clearer screenshot, or type the message in the box.',
  load_failed:
    'The picture reader did not start. Check your connection, reload the page and try again, or type the message in the box.',
  timeout:
    'Reading the picture took too long. Try a smaller screenshot, or type the message in the box.',
  load_timeout:
    'The reader is taking too long to load. Check your internet, or type the message in the box.',
  cancelled: 'Reading the picture was stopped.',
};
