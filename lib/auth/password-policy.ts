import { COMMON_PASSWORDS } from './common-passwords';

export const MIN_PASSWORD_CHARS = 10;
export const MAX_PASSWORD_CHARS = 64;
export const MAX_PASSWORD_BYTES = 72;

export interface PasswordChecklist {
  minLength: boolean;
  maxLength: boolean;
  maxBytes: boolean;
  notCommon: boolean;
  noEmailLocalPart: boolean;
}

export type PasswordStrength = 'Weak' | 'Okay' | 'Strong';

export interface PasswordValidationResult {
  valid: boolean;
  reason?: string;
  checklist: PasswordChecklist;
  strength: PasswordStrength;
  score: number;
}

export function evaluatePassword(
  password: string,
  email?: string,
): PasswordValidationResult {
  const byteLength = new TextEncoder().encode(password).byteLength;
  const lower = password.toLowerCase();
  const localPart = email?.trim().toLowerCase().split('@')[0] ?? '';

  const checklist: PasswordChecklist = {
    minLength: password.length >= MIN_PASSWORD_CHARS,
    maxLength: password.length <= MAX_PASSWORD_CHARS,
    maxBytes: byteLength <= MAX_PASSWORD_BYTES,
    notCommon: password.length > 0 && !COMMON_PASSWORDS.has(lower),
    noEmailLocalPart:
      !localPart || localPart.length === 0 || !lower.includes(localPart),
  };

  let score = 0;
  if (checklist.minLength) score += 1;
  if (password.length >= 14) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1;

  let strength: PasswordStrength = 'Weak';
  if (
    checklist.minLength &&
    checklist.notCommon &&
    checklist.noEmailLocalPart &&
    score >= 4
  ) {
    strength = 'Strong';
  } else if (
    checklist.minLength &&
    checklist.notCommon &&
    checklist.noEmailLocalPart &&
    score >= 2
  ) {
    strength = 'Okay';
  }

  if (!checklist.minLength) {
    return {
      valid: false,
      reason: `Password must be at least ${MIN_PASSWORD_CHARS} characters.`,
      checklist,
      strength,
      score,
    };
  }
  if (!checklist.maxLength) {
    return {
      valid: false,
      reason: `Password must be at most ${MAX_PASSWORD_CHARS} characters.`,
      checklist,
      strength,
      score,
    };
  }
  if (!checklist.maxBytes) {
    return {
      valid: false,
      reason: `Password must not exceed ${MAX_PASSWORD_BYTES} bytes.`,
      checklist,
      strength,
      score,
    };
  }
  if (!checklist.notCommon) {
    return {
      valid: false,
      reason: 'Choose a less common password.',
      checklist,
      strength,
      score,
    };
  }
  if (!checklist.noEmailLocalPart) {
    return {
      valid: false,
      reason: 'Password must not contain your email name.',
      checklist,
      strength,
      score,
    };
  }

  return { valid: true, checklist, strength, score };
}

export function validatePasswordPolicy(
  password: string,
  email?: string,
): { valid: boolean; reason?: string } {
  const result = evaluatePassword(password, email);
  return result.valid ? { valid: true } : { valid: false, reason: result.reason };
}
