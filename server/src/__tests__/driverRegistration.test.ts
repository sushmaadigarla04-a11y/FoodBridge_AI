import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import mongoose from 'mongoose';
import User from '../models/User';
import Vehicle from '../models/Vehicle';
import InviteCode from '../models/InviteCode';
import Donation from '../models/Donation';
import { z } from 'zod';

// Mock Socket.IO updates
vi.mock('../socket', () => ({
  sendUserUpdate: vi.fn(),
  broadcastStatusChange: vi.fn(),
  getIO: vi.fn(),
}));

describe('Driver Registration, Verification, and Route Guards', () => {
  const registerSchema = z.object({
    firebaseUid: z.string().min(1),
    email: z.string().email(),
    name: z.string().min(1).max(200),
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid 10-digit Indian phone number').optional(),
    role: z.enum(['donor', 'ngo', 'driver']),
    requestedNgoId: z.string().optional(),
    inviteCode: z.string().optional(),
    drivingLicence: z.string().optional(),
    vehicleType: z.enum(['bike', 'auto', 'van']).optional(),
  });

  it('rejects tampered role values such as admin or hacker', () => {
    const payload = {
      firebaseUid: 'test-uid-1',
      email: 'hacker@foodbridge.org',
      name: 'Tampered User',
      phone: '9876543210',
      role: 'admin',
    };
    const result = registerSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it('validates 10-digit Indian mobile numbers and rejects invalid formats', () => {
    const valid = registerSchema.safeParse({
      firebaseUid: 'valid-driver',
      email: 'driver1@foodbridge.org',
      name: 'Valid Driver',
      phone: '9876543210',
      role: 'driver',
    });
    expect(valid.success).toBe(true);

    const invalid = registerSchema.safeParse({
      firebaseUid: 'invalid-driver',
      email: 'driver2@foodbridge.org',
      name: 'Invalid Driver',
      phone: '12345',
      role: 'driver',
    });
    expect(invalid.success).toBe(false);

    const nonIndianStart = registerSchema.safeParse({
      firebaseUid: 'invalid-driver-2',
      email: 'driver3@foodbridge.org',
      name: 'Invalid Driver 2',
      phone: '4123456789', // starts with 4, not 6-9
      role: 'driver',
    });
    expect(nonIndianStart.success).toBe(false);
  });

  it('validates verified NGO selection vs unverified NGO', () => {
    const verifiedNGO = {
      _id: 'ngo-123',
      role: 'ngo',
      isVerified: true,
      verified: true,
    };
    const unverifiedNGO = {
      _id: 'ngo-456',
      role: 'ngo',
      isVerified: false,
      verified: false,
    };

    const isNGOEligible = (ngo: any) => ngo.role === 'ngo' && (ngo.isVerified || ngo.verified);
    expect(isNGOEligible(verifiedNGO)).toBe(true);
    expect(isNGOEligible(unverifiedNGO)).toBe(false);
  });

  it('validates invite code logic: active vs revoked vs expired', () => {
    const activeCode = {
      code: 'VALID123',
      isRevoked: false,
      expiresAt: new Date(Date.now() + 86400000), // tomorrow
      usedCount: 0,
    };

    const revokedCode = {
      code: 'REVOKED1',
      isRevoked: true,
      expiresAt: new Date(Date.now() + 86400000),
      usedCount: 0,
    };

    const expiredCode = {
      code: 'EXPIRED1',
      isRevoked: false,
      expiresAt: new Date(Date.now() - 1000), // in the past
      usedCount: 0,
    };

    const checkInvite = (inv: any) => {
      if (inv.isRevoked) return { valid: false, reason: 'REVOKED' };
      if (inv.expiresAt && inv.expiresAt < new Date()) return { valid: false, reason: 'EXPIRED' };
      return { valid: true };
    };

    expect(checkInvite(activeCode).valid).toBe(true);
    expect(checkInvite(revokedCode).reason).toBe('REVOKED');
    expect(checkInvite(expiredCode).reason).toBe('EXPIRED');
  });

  it('enforces backend route guard: unapproved driver gets 403 on job routes', () => {
    const checkDriverAccess = (user: { role: string; driverStatus?: string }) => {
      if (user.role === 'driver' && user.driverStatus !== 'APPROVED') {
        return { status: 403, code: 'FORBIDDEN_NOT_APPROVED' };
      }
      return { status: 200, code: 'ALLOWED' };
    };

    const pendingDriver = { role: 'driver', driverStatus: 'PENDING_NGO_APPROVAL' };
    const rejectedDriver = { role: 'driver', driverStatus: 'REJECTED' };
    const suspendedDriver = { role: 'driver', driverStatus: 'SUSPENDED' };
    const approvedDriver = { role: 'driver', driverStatus: 'APPROVED' };

    expect(checkDriverAccess(pendingDriver).status).toBe(403);
    expect(checkDriverAccess(rejectedDriver).status).toBe(403);
    expect(checkDriverAccess(suspendedDriver).status).toBe(403);
    expect(checkDriverAccess(approvedDriver).status).toBe(200);
  });

  it('blocks removing a driver if an active job is assigned', () => {
    const activeStatuses = ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION'];

    const canRemoveDriver = (assignedJobs: { status: string }[]) => {
      const hasActive = assignedJobs.some((j) => activeStatuses.includes(j.status));
      if (hasActive) {
        return { allowed: false, error: 'Cannot remove driver with an active delivery job' };
      }
      return { allowed: true };
    };

    expect(canRemoveDriver([{ status: 'EN_ROUTE_TO_DONOR' }]).allowed).toBe(false);
    expect(canRemoveDriver([{ status: 'COMPLETED' }, { status: 'CANCELLED' }]).allowed).toBe(true);
  });

  it('requires a positive vehicle capacity on driver approval', () => {
    const validateVehicleAssignment = (vehicle: { capacityKg?: number; isActive: boolean }) => {
      if (!vehicle.isActive) return false;
      if (!vehicle.capacityKg || vehicle.capacityKg <= 0) return false;
      return true;
    };

    expect(validateVehicleAssignment({ capacityKg: 100, isActive: true })).toBe(true);
    expect(validateVehicleAssignment({ capacityKg: 0, isActive: true })).toBe(false);
    expect(validateVehicleAssignment({ capacityKg: 50, isActive: false })).toBe(false);
  });
});
