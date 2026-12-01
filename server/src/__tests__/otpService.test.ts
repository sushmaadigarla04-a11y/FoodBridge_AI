import { describe, it, expect } from 'vitest';
import { generateOtp, verifyOtp } from '../services/otpService';

describe('OTP Service and Security Verification', () => {
  it('generates a secure 6-digit numeric OTP with 15-minute expiry', async () => {
    const { code, hash, expiresAt, attempts } = await generateOtp();

    expect(code).toMatch(/^[0-9]{6}$/);
    expect(hash).not.toBe(code);
    expect(hash.startsWith('$2')).toBe(true); // bcrypt hash prefix
    expect(attempts).toBe(0);

    const now = new Date();
    const expiryDiffMinutes = (expiresAt.getTime() - now.getTime()) / (60 * 1000);
    expect(expiryDiffMinutes).toBeGreaterThanOrEqual(14.9);
    expect(expiryDiffMinutes).toBeLessThanOrEqual(15.1);
  });

  it('accepts correct code on the first attempt', async () => {
    const { code, hash, expiresAt } = await generateOtp();
    const result = await verifyOtp(code, hash, expiresAt, 0);

    expect(result.valid).toBe(true);
    expect(result.expired).toBe(false);
    expect(result.locked).toBe(false);
  });

  it('rejects wrong code and reports remaining attempts', async () => {
    const { hash, expiresAt } = await generateOtp();
    const result = await verifyOtp('000000', hash, expiresAt, 0);

    expect(result.valid).toBe(false);
    expect(result.expired).toBe(false);
    expect(result.locked).toBe(false);
    expect(result.attemptsRemaining).toBe(4);
    expect(result.reason).toBe('INVALID');
  });

  it('rejects expired code even if code is correct', async () => {
    const { code, hash } = await generateOtp();
    const expiredDate = new Date(Date.now() - 1000); // in the past
    const result = await verifyOtp(code, hash, expiredDate, 0);

    expect(result.valid).toBe(false);
    expect(result.expired).toBe(true);
    expect(result.reason).toBe('EXPIRED');
  });

  it('locks after 5 failed attempts', async () => {
    const { hash, expiresAt } = await generateOtp();

    // 5th attempt
    const result = await verifyOtp('000000', hash, expiresAt, 4);

    expect(result.valid).toBe(false);
    expect(result.locked).toBe(true);
    expect(result.attemptsRemaining).toBe(0);
    expect(result.reason).toBe('LOCKED');

    // Subsequent attempt while locked
    const resultLocked = await verifyOtp('000000', hash, expiresAt, 5);
    expect(resultLocked.locked).toBe(true);
    expect(resultLocked.reason).toBe('LOCKED');
  });

  it('rejects replay when OTP hash is cleared or empty', async () => {
    const dummyHash = '';
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const result = await verifyOtp('123456', dummyHash, expiresAt, 0);
    expect(result.valid).toBe(false);
  });
});
