/** Small building blocks shared by the signal tables. */

/** Any kind of gift or prepaid card. */
export const GIFT_CARD =
  String.raw`(?:(?:gift|prepaid|reload)\s*cards?|(?:apple|google play|itunes|steam|ebay|target|vanilla|amazon|walmart)\s+(?:gift\s*)?cards?|green dot|moneypak)`;

/** A US-style phone number, including the invented 555-0123 form. */
export const PHONE = String.raw`(?:\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}|\b\d{3}[-. ]\d{4}\b|\b1[-. ]?8\d\d[-. ]?\d{3}[-. ]?\d{4}\b)`;

/** Like CL, but a decimal point inside a number (1.99) does not end the sentence. */
export const CLD = String.raw`(?:[^.!?\n]|\.(?=\d))`;

/** Stay inside one sentence. */
export const CL = String.raw`[^.!?\n]`;

/** Build global regexes from source strings. */
export function g(...sources: string[]): RegExp[] {
  return sources.map((s) => new RegExp(s, 'g'));
}

/** One global regex from a source string (for concept roles). */
export function r(source: string): RegExp {
  return new RegExp(source, 'g');
}

/** Words for money, in digits or words. */
export const MONEY_WORDS = String.raw`(?:cash|envelope|bills|savings|money|funds|balance|retirement|pension|\$\s?\d[\d,.]*|\d[\d,]*\s+dollars|\w+\s+thousand(?:\s+dollars)?|thousand|hundreds?)`;

/** A relative, by any usual name. */
export const RELATIVE = String.raw`(?:grand(?:son|daughter|child|children|ma|pa|mother|father)|nephew|niece|son|daughter|husband|wife|brother|sister|mom|mum|mother|dad|father|nana|papa|aunt|auntie|uncle|cousin)`;
