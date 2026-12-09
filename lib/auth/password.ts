import bcrypt from 'bcryptjs';
export {
  MAX_PASSWORD_BYTES,
  MAX_PASSWORD_CHARS,
  MIN_PASSWORD_CHARS,
  evaluatePassword,
  validatePasswordPolicy,
  type PasswordChecklist,
  type PasswordStrength,
  type PasswordValidationResult,
} from './password-policy';

export const BCRYPT_COST = 12;

// Precomputed cost-12 bcrypt hash used for constant-time dummy verification
const DUMMY_BCRYPT_HASH =
  '$2b$12$C6UzMDM.H6dfI/f/IKxGhu5uA5s3m7k7kY5yC8q1nH9p9X3z6y0mK';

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
