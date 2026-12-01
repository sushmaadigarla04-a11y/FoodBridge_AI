import { Router, Request, Response } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import User from '../models/User';
import Vehicle from '../models/Vehicle';
import Donation from '../models/Donation';
import InviteCode from '../models/InviteCode';
import Notification from '../models/Notification';
import { verifyAuth, requireRole } from '../middleware/auth';
import { sendUserUpdate } from '../socket';

const router = Router();

const createDriverSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  vehicleId: z.string().optional(),
});

// ---------------------------------------------------------------------------
// 1. NGO: List active/approved drivers
// ---------------------------------------------------------------------------
router.get('/drivers', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const drivers = await User.find({
      ngoId: (req as any).user._id,
      role: 'driver',
      driverStatus: { $in: ['APPROVED', 'SUSPENDED'] },
    }).populate('vehicleId');
    res.json(drivers);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 2. NGO: Create driver directly (Starts as APPROVED)
// ---------------------------------------------------------------------------
router.post('/drivers', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const data = createDriverSchema.parse(req.body);

    const existingEmail = await User.findOne({ email: data.email.toLowerCase() });
    if (existingEmail) {
      res.status(400).json({ code: 'EMAIL_IN_USE', message: 'Driver email already in use' });
      return;
    }

    const existingPhone = await User.findOne({ phone: data.phone });
    if (existingPhone) {
      res.status(400).json({ code: 'PHONE_IN_USE', message: 'Driver phone already in use' });
      return;
    }

    if (data.vehicleId) {
      const vehicle = await Vehicle.findOne({
        _id: data.vehicleId,
        ngoId: (req as any).user._id,
        isActive: true,
      });
      if (!vehicle || vehicle.capacityKg <= 0) {
        res.status(400).json({ code: 'INVALID_VEHICLE', message: 'Vehicle capacity must be set' });
        return;
      }
    }

    const driver = new User({
      firebaseUid: `driver-${Date.now()}`,
      name: data.name,
      email: data.email.toLowerCase(),
      phone: data.phone,
      role: 'driver',
      driverStatus: 'APPROVED',
      ngoId: (req as any).user._id,
      vehicleId: data.vehicleId,
      isOnline: false,
      isVerified: true,
      consentTimestamp: new Date(),
      consentPolicyVersion: '1.0',
    });

    await driver.save();
    res.status(201).json(driver);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 3. NGO & Admin: Get pending join requests
// ---------------------------------------------------------------------------
router.get('/driver-requests', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const filter: any = {
      role: 'driver',
      driverStatus: 'PENDING_NGO_APPROVAL',
    };
    if (user.role === 'ngo') {
      filter.requestedNgoId = user._id;
    }

    // Drivers with inviteCodeUsed are sorted first, then by newest
    const requests = await User.find(filter)
      .populate('requestedNgoId', 'name organizationName address phone')
      .sort({ inviteCodeUsed: -1, createdAt: -1 });

    res.json(requests);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 4. NGO & Admin: Approve driver join request
// ---------------------------------------------------------------------------
router.post('/driver-requests/:id/approve', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const { vehicleId } = req.body;

    let driverQuery: any = {
      _id: req.params.id,
      role: 'driver',
      driverStatus: 'PENDING_NGO_APPROVAL',
    };

    if (user.role === 'ngo') {
      driverQuery.requestedNgoId = user._id;

      if (!vehicleId) {
        res.status(400).json({ code: 'VEHICLE_REQUIRED', message: 'Assigned vehicle is required to approve driver' });
        return;
      }

      const vehicle = await Vehicle.findOne({
        _id: vehicleId,
        ngoId: user._id,
        isActive: true,
      });

      if (!vehicle || !vehicle.capacityKg || vehicle.capacityKg <= 0) {
        res.status(400).json({
          code: 'VEHICLE_INVALID_CAPACITY',
          message: 'Assigned vehicle must exist and have capacity set greater than zero',
        });
        return;
      }
    }

    const driver = await User.findOne(driverQuery);

    if (!driver) {
      res.status(404).json({ code: 'DRIVER_NOT_FOUND', message: 'Pending driver join request not found' });
      return;
    }

    driver.driverStatus = 'APPROVED';
    driver.isVerified = true;

    if (user.role === 'ngo') {
      driver.ngoId = user._id;
      driver.vehicleId = vehicleId as any;
    } else if (user.role === 'admin') {
      if (driver.requestedNgoId) {
        driver.ngoId = driver.requestedNgoId;
      }
      if (vehicleId) {
        driver.vehicleId = vehicleId as any;
      }
    }

    await driver.save();

    const approverName = user.organizationName || user.name || 'FoodBridge Admin';

    // Send in-app notification with code and params
    await Notification.create({
      userId: driver._id,
      code: 'DRIVER_APPROVED',
      params: {
        ngoName: approverName,
        vehicleReg: driver.vehicleId ? 'Assigned' : 'Active',
      },
    });

    // Notify driver in real time over Socket.IO
    sendUserUpdate(driver._id.toString(), 'driver_status_updated', {
      status: 'APPROVED',
      ngoName: approverName,
    });

    res.json({ message: 'Driver approved successfully', driver });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 5. NGO & Admin: Reject driver join request (reason required)
// ---------------------------------------------------------------------------
router.post('/driver-requests/:id/reject', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const { reason } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      res.status(400).json({ code: 'REJECTION_REASON_REQUIRED', message: 'Rejection reason is required' });
      return;
    }

    let driverQuery: any = {
      _id: req.params.id,
      role: 'driver',
      driverStatus: 'PENDING_NGO_APPROVAL',
    };

    if (user.role === 'ngo') {
      driverQuery.requestedNgoId = user._id;
    }

    const driver = await User.findOne(driverQuery);

    if (!driver) {
      res.status(404).json({ code: 'DRIVER_NOT_FOUND', message: 'Pending driver join request not found' });
      return;
    }

    driver.driverStatus = 'REJECTED';
    driver.rejectionReason = reason.trim();
    await driver.save();

    const rejecterName = user.organizationName || user.name || 'FoodBridge Admin';

    // In-app notification
    await Notification.create({
      userId: driver._id,
      code: 'DRIVER_REJECTED',
      params: {
        ngoName: rejecterName,
        reason: reason.trim(),
      },
    });

    // Real-time update
    sendUserUpdate(driver._id.toString(), 'driver_status_updated', {
      status: 'REJECTED',
      ngoName: rejecterName,
      reason: reason.trim(),
    });

    res.json({ message: 'Driver request rejected', driver });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 6. NGO: Suspend driver
// ---------------------------------------------------------------------------
router.patch('/drivers/:id/suspend', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const driver = await User.findOne({
      _id: req.params.id,
      ngoId: (req as any).user._id,
      role: 'driver',
    });

    if (!driver) {
      res.status(404).json({ code: 'DRIVER_NOT_FOUND', message: 'Driver not found' });
      return;
    }

    const newStatus = driver.driverStatus === 'SUSPENDED' ? 'APPROVED' : 'SUSPENDED';
    driver.driverStatus = newStatus;
    if (newStatus === 'SUSPENDED') {
      driver.isOnline = false;
    }
    await driver.save();

    res.json({ message: `Driver status updated to ${newStatus}`, driverStatus: newStatus });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 7. NGO: Remove driver (blocked if active job exists)
// ---------------------------------------------------------------------------
router.delete('/drivers/:id', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const driverId = req.params.id;

    // Check if driver has an active delivery job
    const activeJob = await Donation.findOne({
      assignedDriver: driverId,
      status: {
        $in: ['DISPATCHED', 'EN_ROUTE_TO_DONOR', 'PICKED_UP', 'EN_ROUTE_TO_DISTRIBUTION'],
      },
    });

    if (activeJob) {
      res.status(400).json({
        code: 'CANNOT_REMOVE_DRIVER_WITH_ACTIVE_JOB',
        message: 'Cannot remove driver with an active delivery job',
      });
      return;
    }

    const driver = await User.findOne({
      _id: driverId,
      ngoId: (req as any).user._id,
      role: 'driver',
    });

    if (!driver) {
      res.status(404).json({ code: 'DRIVER_NOT_FOUND', message: 'Driver not found' });
      return;
    }

    driver.ngoId = undefined;
    driver.vehicleId = undefined;
    driver.driverStatus = 'REJECTED';
    driver.isOnline = false;
    await driver.save();

    res.json({ message: 'Driver successfully unlinked from NGO' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 8. NGO: Create invite code (8 chars random, optional expiry)
// ---------------------------------------------------------------------------
router.post('/invite-codes', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { expiresInDays } = req.body;
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();

    let expiresAt: Date | undefined = undefined;
    if (expiresInDays && Number(expiresInDays) > 0) {
      expiresAt = new Date(Date.now() + Number(expiresInDays) * 24 * 60 * 60 * 1000);
    }

    const invite = await InviteCode.create({
      code,
      ngoId: (req as any).user._id,
      createdBy: (req as any).user._id,
      expiresAt,
    });

    res.status(201).json(invite);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 9. NGO: List invite codes
// ---------------------------------------------------------------------------
router.get('/invite-codes', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const codes = await InviteCode.find({ ngoId: (req as any).user._id }).sort({ createdAt: -1 });
    res.json(codes);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 10. NGO: Revoke invite code
// ---------------------------------------------------------------------------
router.patch('/invite-codes/:id/revoke', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const invite = await InviteCode.findOneAndUpdate(
      { _id: req.params.id, ngoId: (req as any).user._id },
      { isRevoked: true },
      { new: true }
    );
    if (!invite) {
      res.status(404).json({ code: 'CODE_NOT_FOUND', message: 'Invite code not found' });
      return;
    }
    res.json({ message: 'Invite code revoked', invite });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 11. Driver: Get own status info (Pending / Approved / Rejected)
// ---------------------------------------------------------------------------
router.get('/driver/status-info', verifyAuth, requireRole(['driver']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user._id)
      .populate('requestedNgoId', 'name organizationName address phone')
      .populate('ngoId', 'name organizationName address phone')
      .populate('vehicleId', 'registrationNumber type capacityKg');

    if (!user) {
      res.status(404).json({ code: 'USER_NOT_FOUND', message: 'User not found' });
      return;
    }

    res.json({
      driverStatus: user.driverStatus || 'APPROVED',
      requestedNgo: user.requestedNgoId,
      assignedNgo: user.ngoId,
      vehicle: user.vehicleId,
      rejectionReason: user.rejectionReason,
      createdAt: user.createdAt,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 12. Driver: Cancel own join request
// ---------------------------------------------------------------------------
router.post('/driver/cancel-request', verifyAuth, requireRole(['driver']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user._id);
    if (!user) {
      res.status(404).json({ code: 'USER_NOT_FOUND' });
      return;
    }

    user.driverStatus = 'REJECTED';
    user.rejectionReason = 'Request cancelled by driver';
    user.requestedNgoId = undefined;
    await user.save();

    res.json({ message: 'Request cancelled successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 13. Driver: Re-request approval from another NGO or invite code
// ---------------------------------------------------------------------------
router.post('/driver/re-request', verifyAuth, requireRole(['driver']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { requestedNgoId, inviteCode } = req.body;
    let resolvedNgoId = requestedNgoId;
    let usedCode: string | undefined = undefined;

    if (inviteCode) {
      const codeUpper = inviteCode.trim().toUpperCase();
      const invite = await InviteCode.findOne({ code: codeUpper, isRevoked: false });
      if (!invite) {
        res.status(400).json({ code: 'INVALID_INVITE_CODE', message: 'Invite code is invalid or revoked' });
        return;
      }
      if (invite.expiresAt && invite.expiresAt < new Date()) {
        res.status(400).json({ code: 'EXPIRED_INVITE_CODE', message: 'Invite code has expired' });
        return;
      }
      resolvedNgoId = invite.ngoId.toString();
      usedCode = invite.code;
      invite.usedCount += 1;
      await invite.save();
    } else if (requestedNgoId) {
      const ngo = await User.findOne({
        _id: requestedNgoId,
        role: 'ngo',
        $or: [{ isVerified: true }, { verified: true }],
      });
      if (!ngo) {
        res.status(400).json({ code: 'NGO_NOT_VERIFIED', message: 'Selected NGO is unverified or does not exist' });
        return;
      }
    } else {
      res.status(400).json({ code: 'NGO_REQUIRED', message: 'Select an NGO or provide an invite code' });
      return;
    }

    const user = await User.findById((req as any).user._id);
    if (!user) {
      res.status(404).json({ code: 'USER_NOT_FOUND' });
      return;
    }

    user.requestedNgoId = resolvedNgoId;
    user.inviteCodeUsed = usedCode;
    user.driverStatus = 'PENDING_NGO_APPROVAL';
    user.rejectionReason = undefined;
    await user.save();

    await Notification.create({
      userId: resolvedNgoId,
      code: 'DRIVER_JOIN_REQUEST',
      params: { driverName: user.name, driverId: user._id },
    });

    sendUserUpdate(resolvedNgoId.toString(), 'driver_request_created', {
      driverId: user._id,
      driverName: user.name,
      inviteCodeUsed: !!usedCode,
    });

    res.json({ message: 'Request submitted successfully', driverStatus: 'PENDING_NGO_APPROVAL' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 14. Driver: Online/offline toggle (Blocked if not APPROVED)
// ---------------------------------------------------------------------------
router.put('/driver/status', verifyAuth, requireRole(['driver']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user._id);
    if (!user || user.driverStatus !== 'APPROVED') {
      res.status(403).json({
        code: 'FORBIDDEN_NOT_APPROVED',
        message: 'Driver account must be approved by NGO before going online',
      });
      return;
    }

    const { isOnline } = req.body;
    user.isOnline = Boolean(isOnline);
    await user.save();
    res.json({ isOnline: user.isOnline });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 15. Driver: Update GPS location (Blocked if not APPROVED)
// ---------------------------------------------------------------------------
router.put('/driver/location', verifyAuth, requireRole(['driver']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user._id);
    if (!user || user.driverStatus !== 'APPROVED') {
      res.status(403).json({
        code: 'FORBIDDEN_NOT_APPROVED',
        message: 'Driver account must be approved by NGO to update location',
      });
      return;
    }

    const { lat, lng } = req.body;
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      res.status(400).json({ error: 'Valid coordinates required' });
      return;
    }

    user.lastLocation = {
      type: 'Point',
      coordinates: [lng, lat],
    };
    user.lastLocationAt = new Date();
    await user.save();

    res.json({ message: 'Location updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
