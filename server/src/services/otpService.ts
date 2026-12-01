import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export interface OtpRecord {
  code: string; // Plaintext (returned only once for display to authorized party)
  hash: string;
  expiresAt: Date;
  attempts: number;
}

const OTP_EXPIRY_MINUTES = 15;
const MAX_ATTEMPTS = 5;

/**
 * Generates a secure 6-digit numeric OTP.
 * Stored hashed with bcrypt, valid for 10 minutes.
 */
export async function generateOtp(): Promise<OtpRecord> {
  // Generate cryptographically strong 6-digit number (100000 - 999999)
  const randomNum = crypto.randomInt(100000, 1000000);
  const code = randomNum.toString();

  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(code, salt);

  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

  return {
    code,
    hash,
    expiresAt,
    attempts: 0,
  };
}

export interface VerifyOtpResult {
  valid: boolean;
  expired: boolean;
  locked: boolean;
  attemptsRemaining: number;
  reason?: string;
}

/**
 * Verifies an entered OTP against the stored hash, expiration, and attempt count.
 */
export async function verifyOtp(
  enteredCode: string,
  storedHash: string,
  expiresAt: Date,
  currentAttempts: number
): Promise<VerifyOtpResult> {
  const now = new Date();

  // Check lockout
  if (currentAttempts >= MAX_ATTEMPTS) {
    return {
      valid: false,
      expired: false,
      locked: true,
      attemptsRemaining: 0,
      reason: 'LOCKED',
    };
  }

  // Check expiration
  if (now > new Date(expiresAt)) {
    return {
      valid: false,
      expired: true,
      locked: false,
      attemptsRemaining: MAX_ATTEMPTS - currentAttempts,
      reason: 'EXPIRED',
    };
  }

  const isMatch = await bcrypt.compare(enteredCode.trim(), storedHash);

  if (isMatch) {
    return {
      valid: true,
      expired: false,
      locked: false,
      attemptsRemaining: MAX_ATTEMPTS - currentAttempts,
    };
  }

  const newAttempts = currentAttempts + 1;
  const isNowLocked = newAttempts >= MAX_ATTEMPTS;

  return {
    valid: false,
    expired: false,
    locked: isNowLocked,
    attemptsRemaining: Math.max(0, MAX_ATTEMPTS - newAttempts),
    reason: isNowLocked ? 'LOCKED' : 'INVALID',
  };
}
