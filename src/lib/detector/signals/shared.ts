/** Small building blocks shared by the signal tables. */

/** Any kind of gift or prepaid card. */
export const GIFT_CARD =
  String.raw`(?:(?:gift|prepaid|reload)\s*cards?|(?:apple|google play|itunes|steam|ebay|target|vanilla|amazon|walmart)\s+(?:gift\s*)?cards?|green dot|moneypak)`;

/** A US-style phone number, including the invented 555-0123 form. */
export const PHONE = String.raw`(?:\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}|\b\d{3}[-. ]\d{4}\b|\b1[-. ]?8\d\d[-. ]?\d{3}[-. ]?\d{4}\b)`;

/** Stay inside one sentence. */
export const CL = String.raw`[^.!?\n]`;

/** Build global regexes from source strings. */
export function g(...sources: string[]): RegExp[] {
  return sources.map((s) => new RegExp(s, 'g'));
}
