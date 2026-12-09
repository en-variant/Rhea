import bcrypt from 'bcryptjs';
import { COMMON_PASSWORDS } from './common-passwords';

export const BCRYPT_COST = 12;
export const MIN_PASSWORD_CHARS = 10;
export const MAX_PASSWORD_CHARS = 64;
export const MAX_PASSWORD_BYTES = 72;

// Precomputed cost-12 bcrypt hash used for constant-time dummy verification
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu5uA5s3m7k7kY5yC8q1nH9p9X3z6y0mK';

export interface PasswordValidationResult {
  valid: boolean;
  reason?: string;
}

export function validatePasswordPolicy(
  password: string,
  email?: string,
): PasswordValidationResult {
  if (password.length < MIN_PASSWORD_CHARS) {
    return {
      valid: false,
      reason: `Password must be at least ${MIN_PASSWORD_CHARS} characters.`,
    };
  }
  if (password.length > MAX_PASSWORD_CHARS) {
    return {
      valid: false,
      reason: `Password must be at most ${MAX_PASSWORD_CHARS} characters.`,
    };
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    return {
      valid: false,
      reason: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`,
    };
  }

  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) {
    return {
      valid: false,
      reason: 'Choose a less common password.',
    };
  }

  if (email) {
    const localPart = email.trim().toLowerCase().split('@')[0];
    if (localPart && localPart.length > 0 && lower.includes(localPart)) {
      return {
        valid: false,
        reason: 'Password must not contain your email name.',
      };
    }
  }

  return { valid: true };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(
  password: string,
  passwordHash: string | null | undefined,
): Promise<boolean> {
  if (!passwordHash) {
    await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(password, passwordHash);
}
