const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789';
const ID_LENGTH = 8;

/**
 * Generate a prefixed 8-character lowercase alphanumeric ID using crypto.getRandomValues.
 * Uses rejection sampling to avoid modulo bias.
 */
export function newId(prefix: 'p' | 'b' | 's'): string {
  const maxValid = Math.floor(256 / ALPHABET.length) * ALPHABET.length; // 252
  const chars: string[] = [];
  const buf = new Uint8Array(16);

  while (chars.length < ID_LENGTH) {
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length && chars.length < ID_LENGTH; i++) {
      const byte = buf[i];
      if (byte < maxValid) {
        chars.push(ALPHABET[byte % ALPHABET.length]);
      }
    }
  }

  return `${prefix}_${chars.join('')}`;
}
