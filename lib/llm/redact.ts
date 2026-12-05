const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

// Matches international or local phone numbers (7-15 digits) without touching prices ($1200) or short numbers
const PHONE_REGEX =
  /(?<!\$)(?:(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)[\s.-]?)\d{3,5}[\s.-]?\d{3,5}(?:[\s.-]?\d{2,4})?|(?:\+\d{1,3}[\s.-]?)?\b\d{3,5}[\s.-]\d{3,5}(?:[\s.-]\d{2,5})?\b|\b\+?\d{10,15}\b)/g;

/**
 * Replaces emails with [email] and phone numbers with [phone] as a secondary check for optional generated wording. This is not a complete PII detector.
 */
export function redact(text: string): string {
  if (!text) return '';
  return text.replace(EMAIL_REGEX, '[email]').replace(PHONE_REGEX, '[phone]');
}
