import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import rateLimit from 'express-rate-limit';
import Donation from '../models/Donation';
import User from '../models/User';
import Vehicle from '../models/Vehicle';
import { assessFoodSafety } from '../services/safetyService';
import { getVehicleRecommendation, estimateFuelCost } from '../utils/vehicleRule';
import { getRoadRoute, rankDriversForPickup } from '../services/routingService';
import { generateOtp, verifyOtp } from '../services/otpService';
import { transitionDonation } from '../utils/statusMachine';
import { verifyAuth, requireRole } from '../middleware/auth';
import { haversineDistance } from '../utils/haversine';

const router = Router();

const requireApprovedDriver = (req: Request, res: Response, next: NextFunction): void => {
  const user = (req as any).user;
  if (user?.role === 'driver' && user?.driverStatus !== 'APPROVED') {
    res.status(403).json({ code: 'FORBIDDEN_NOT_APPROVED', error: 'Driver account is not approved yet' });
    return;
  }
  next();
};

// ---------------------------------------------------------------------------
// GET /api/donations - Query donations with role and status filters
// ---------------------------------------------------------------------------
router.get('/', verifyAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const { assignedDriver, role, status } = req.query;

    if (user.role === 'driver' || assignedDriver === 'me') {
      if (user.role === 'driver' && user.driverStatus !== 'APPROVED') {
        res.status(403).json({ code: 'FORBIDDEN_NOT_APPROVED', error: 'Driver account is not approved yet' });
        return;
      }
      const query: any = { assignedDriver: user._id };
      if (status) query.status = status;
      const donations = await Donation.find(query)
        .populate('donorId', 'name phone address')
        .populate('claimedByNGO', 'organizationName name address distributionAddress phone')
        .populate('vehicleId')
        .sort({ updatedAt: -1 });
      res.json(donations);
      return;
    }

    if (user.role === 'donor' || role === 'donor') {
      const query: any = { donorId: user._id };
      if (status) query.status = status;
      const donations = await Donation.find(query).sort({ createdAt: -1 });
      res.json(donations);
      return;
    }

    if (user.role === 'ngo' || role === 'ngo') {
      const query: any = { claimedByNGO: user._id };
      if (status) query.status = status;
      const donations = await Donation.find(query)
        .populate('donorId', 'name phone address')
        .populate('assignedDriver', 'name phone')
        .populate('vehicleId')
        .sort({ updatedAt: -1 });
      res.json(donations);
      return;
    }

    const donations = await Donation.find({}).sort({ createdAt: -1 });
    res.json(donations);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Zod Schema for creating listing
const createListingSchema = z.object({
  foodName: z.string().min(2),
  foodType: z.enum([
    'cooked_rice',
    'curry',
    'bread_bakery',
    'dairy',
    'sweets',
    'snacks',
    'fruit',
    'packaged',
  ]),
  weightKg: z.number().positive().max(500, 'Weight over 500 kg must be split into multiple listings'),
  servings: z.number().int().positive(),
  cookedAt: z.string().datetime(),
  bestBefore: z.string().datetime(),
  storageTemp: z.enum(['hot_held', 'room_temp', 'refrigerated']),
  packaging: z.enum(['sealed', 'covered', 'open']),
  pickupAddress: z.string().min(5),
  pickupLat: z.number().min(-90).max(90),
  pickupLng: z.number().min(-180).max(180),
  phone: z.string().min(10),
  photos: z.array(z.string()).min(1).max(3),
  safetyDeclaration: z.boolean().refine((val) => val === true, {
    message: 'Food safety declaration is mandatory',
  }),
});

// 1. Create Food Listing (Donor)
router.post('/', verifyAuth, requireRole(['donor']), async (req: Request, res: Response): Promise<void> => {
  try {
    const validated = createListingSchema.parse(req.body);

    // Assess safety
    const assessment = assessFoodSafety({
      foodType: validated.foodType,
      storageTemp: validated.storageTemp,
      packaging: validated.packaging,
      cookedAt: validated.cookedAt,
      bestBefore: validated.bestBefore,
    });

    // Vehicle recommendation
    const vehicleRec = getVehicleRecommendation(validated.weightKg);

    const initialStatus = assessment.isBlockedUnsafe ? 'REJECTED_UNSAFE' : 'LISTED';

    const donation = new Donation({
      foodName: validated.foodName,
      foodType: validated.foodType,
      weightKg: validated.weightKg,
      servings: validated.servings,
      cookedAt: new Date(validated.cookedAt),
      bestBefore: new Date(validated.bestBefore),
      storageTemp: validated.storageTemp,
      packaging: validated.packaging,
      pickupAddress: validated.pickupAddress,
      pickupLocation: {
        type: 'Point',
        coordinates: [validated.pickupLng, validated.pickupLat],
      },
      phone: validated.phone,
      photos: validated.photos,
      safetyDeclaration: validated.safetyDeclaration,
      assessment: {
        status: assessment.status,
        safeHoursRemaining: assessment.safeHoursRemaining,
        confidence: assessment.confidence,
        reasonCode: assessment.reasonCode,
        assessedAt: new Date(),
      },
      vehicleRecommendation: vehicleRec.type,
      status: initialStatus,
      donorId: (req as any).user._id,
      events: [
        {
          status: initialStatus,
          timestamp: new Date(),
          actor: 'Donor',
          note: assessment.isBlockedUnsafe
            ? 'Food rejected: unsafe to donate'
            : 'Food listed and verified safe',
        },
      ],
    });

    await donation.save();

    if (assessment.isBlockedUnsafe) {
      res.status(400).json({
        code: 'SAFETY_REJECTED',
        message: 'This food is not safe to donate. Please dispose of it safely.',
        assessment,
        donation,
      });
      return;
    }

    res.status(201).json({
      message: 'Listing created successfully',
      donation,
      vehicleRecommendation: vehicleRec,
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 2. Feed of Listed Food for NGOs
router.get('/feed', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user._id);
    const serviceRadiusKm = user?.serviceRadiusKm || 15;
    const ngoCoords = user?.location?.coordinates || [78.1198, 9.9252]; // default Madurai [lng, lat]

    // Find within radius using 2dsphere $near
    const listings = await Donation.find({
      status: 'LISTED',
      pickupLocation: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: ngoCoords,
          },
          $maxDistance: serviceRadiusKm * 1000, // meters
        },
      },
    });

    // Sort: NEAR_EXPIRY first, then by safeHoursRemaining ascending
    const sorted = listings.sort((a, b) => {
      if (a.assessment.status === 'NEAR_EXPIRY' && b.assessment.status !== 'NEAR_EXPIRY') return -1;
      if (a.assessment.status !== 'NEAR_EXPIRY' && b.assessment.status === 'NEAR_EXPIRY') return 1;
      return a.assessment.safeHoursRemaining - b.assessment.safeHoursRemaining;
    });

    // Add distance & fuel cost estimate
    const enriched = sorted.map((item) => {
      const dist = haversineDistance(
        ngoCoords[1],
        ngoCoords[0],
        item.pickupLocation.coordinates[1],
        item.pickupLocation.coordinates[0]
      );
      return {
        ...item.toObject(),
        distanceKm: dist,
        estimatedFuelCost: estimateFuelCost(dist),
      };
    });

    res.json(enriched);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Atomic Claim
router.post('/:id/claim', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const ngoUser = await User.findById((req as any).user._id);
    if (!ngoUser?.isVerified) {
      res.status(403).json({ code: 'NGO_NOT_VERIFIED', message: 'NGO must be verified by admin' });
      return;
    }

    // Atomic claim in MongoDB
    const claimed = await Donation.findOneAndUpdate(
      { _id: (req.params.id as string), status: 'LISTED' },
      {
        status: 'CLAIMED',
        claimedByNGO: ngoUser._id,
        $push: {
          events: {
            status: 'CLAIMED',
            timestamp: new Date(),
            actor: ngoUser.organizationName || 'NGO',
            note: 'Listing claimed by organization',
          },
        },
      },
      { new: true }
    );

    if (!claimed) {
      res.status(409).json({ code: 'ALREADY_CLAIMED', message: 'Listing already claimed or expired' });
      return;
    }

    res.json({ message: 'Claim successful', donation: claimed });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Release Claim
router.post('/:id/release', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason } = req.body;
    const donation = await Donation.findOne({ _id: (req.params.id as string), claimedByNGO: (req as any).user._id });

    if (!donation) {
      res.status(404).json({ error: 'Claim not found or unauthorized' });
      return;
    }

    await transitionDonation(donation._id.toString(), 'LISTED', 'NGO', `Claim released: ${reason || 'Capacity mismatch'}`);
    donation.claimedByNGO = undefined;
    donation.assignedDriver = undefined;
    donation.vehicleId = undefined;
    await donation.save();

    res.json({ message: 'Claim released successfully' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Dispatch Driver & Vehicle
router.post('/:id/dispatch', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { driverId, vehicleId } = req.body;
    const donation = await Donation.findById(req.params.id);

    if (!donation || donation.status !== 'CLAIMED') {
      res.status(400).json({ error: 'Donation must be in CLAIMED status' });
      return;
    }

    const driver = await User.findById(driverId);
    if (!driver || driver.driverStatus !== 'APPROVED') {
      res.status(400).json({ code: 'DRIVER_NOT_APPROVED', error: 'Driver must be approved before receiving dispatches' });
      return;
    }

    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || vehicle.capacityKg < donation.weightKg) {
      res.status(400).json({ error: 'Selected vehicle capacity is insufficient for donation weight' });
      return;
    }

    donation.assignedDriver = driverId;
    donation.vehicleId = vehicleId;
    await donation.save();

    await transitionDonation(donation._id.toString(), 'DISPATCHED', 'NGO', 'Driver dispatched');
    res.json({ message: 'Dispatched successfully', donation });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Driver Job Acceptance
router.post('/:id/accept', verifyAuth, requireRole(['driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }
    await transitionDonation(donation._id.toString(), 'EN_ROUTE_TO_DONOR', 'Driver', 'Driver accepted the job and is en route');
    res.json({ message: 'Job accepted', donation });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Driver Job Decline
router.post('/:id/decline', verifyAuth, requireRole(['driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }
    donation.assignedDriver = undefined;
    donation.vehicleId = undefined;
    await donation.save();
    await transitionDonation(donation._id.toString(), 'CLAIMED', 'Driver', `Driver declined job: ${req.body.reason || 'Unavailable'}`);
    res.json({ message: 'Job declined', donation });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Pre-pickup Checklist & Refusal
router.post('/:id/refuse', verifyAuth, requireRole(['driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const { reason, checklist } = req.body;
    const donation = await Donation.findById(req.params.id);

    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }

    // Return to LISTED status and clear assignment
    await transitionDonation(
      donation._id.toString(),
      'LISTED',
      'Driver',
      `Pickup refused: ${reason}. Checklist: ${JSON.stringify(checklist)}`
    );

    donation.claimedByNGO = undefined;
    donation.assignedDriver = undefined;
    donation.vehicleId = undefined;
    await donation.save();

    res.json({ message: 'Pickup refused. Listing returned to LISTED status.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 7. Pickup OTP Generation (for Donor)
router.post('/:id/pickup-otp/generate', verifyAuth, requireRole(['donor', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }

    const { code, hash, expiresAt } = await generateOtp();
    donation.pickupOtpHash = hash;
    donation.pickupOtpExpiresAt = expiresAt;
    donation.pickupOtpAttempts = 0;
    await donation.save();

    // Plaintext code shown only on donor's screen
    res.json({ code, expiresAt });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Rate limiter for OTP verification: max 5 attempts per minute per IP
const otpVerifyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many OTP verification attempts. Maximum 5 attempts per minute per IP.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// 8. Pickup OTP Verification (by Driver)
router.post('/:id/pickup-otp/verify', otpVerifyLimiter, verifyAuth, requireRole(['driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const { otp } = req.body;
    const donation = await Donation.findById(req.params.id).select('+pickupOtpHash');

    if (!donation || !donation.pickupOtpHash || !donation.pickupOtpExpiresAt) {
      res.status(400).json({ error: 'No active OTP found or code already used' });
      return;
    }

    const verification = await verifyOtp(
      otp,
      donation.pickupOtpHash,
      donation.pickupOtpExpiresAt,
      donation.pickupOtpAttempts
    );

    if (!verification.valid) {
      donation.pickupOtpAttempts += 1;
      if (verification.locked) {
        donation.events.push({
          status: donation.status,
          timestamp: new Date(),
          actor: 'Security',
          note: 'Pickup OTP locked after 5 failed attempts. A new code must be generated.',
        });
      }
      await donation.save();
      res.status(400).json(verification);
      return;
    }

    // OTP Valid -> Clear OTP to prevent replay and transition to PICKED_UP
    donation.pickupOtpHash = undefined;
    donation.pickupOtpExpiresAt = undefined;
    donation.pickupOtpAttempts = 0;
    await donation.save();

    await transitionDonation(donation._id.toString(), 'PICKED_UP', 'Driver', 'Pickup confirmed via OTP');
    res.json({ message: 'Pickup verified successfully' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 9. Arrival OTP Generation (for NGO coordinator)
router.post('/:id/arrival-otp/generate', verifyAuth, requireRole(['ngo', 'admin']), async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }

    const { code, hash, expiresAt } = await generateOtp();
    donation.arrivalOtpHash = hash;
    donation.arrivalOtpExpiresAt = expiresAt;
    donation.arrivalOtpAttempts = 0;
    await donation.save();

    res.json({ code, expiresAt });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. Arrival OTP Verification (by Driver)
router.post('/:id/arrival-otp/verify', otpVerifyLimiter, verifyAuth, requireRole(['driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const { otp } = req.body;
    const donation = await Donation.findById(req.params.id).select('+arrivalOtpHash');

    if (!donation || !donation.arrivalOtpHash || !donation.arrivalOtpExpiresAt) {
      res.status(400).json({ error: 'No active arrival OTP found or code already used' });
      return;
    }

    const verification = await verifyOtp(
      otp,
      donation.arrivalOtpHash,
      donation.arrivalOtpExpiresAt,
      donation.arrivalOtpAttempts
    );

    if (!verification.valid) {
      donation.arrivalOtpAttempts += 1;
      if (verification.locked) {
        donation.events.push({
          status: donation.status,
          timestamp: new Date(),
          actor: 'Security',
          note: 'Arrival OTP locked after 5 failed attempts. A new code must be generated.',
        });
      }
      await donation.save();
      res.status(400).json(verification);
      return;
    }

    // Clear arrival OTP to prevent replay
    donation.arrivalOtpHash = undefined;
    donation.arrivalOtpExpiresAt = undefined;
    donation.arrivalOtpAttempts = 0;
    await donation.save();

    await transitionDonation(donation._id.toString(), 'ARRIVED', 'Driver', 'Arrival confirmed via OTP');
    res.json({ message: 'Arrival verified successfully' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 11. Mark Distributed (NGO)
router.post('/:id/distribute', verifyAuth, requireRole(['ngo']), async (req: Request, res: Response): Promise<void> => {
  try {
    const { peopleServed } = req.body;
    await transitionDonation(
      (req.params.id as string),
      'DISTRIBUTED',
      'NGO',
      `Marked distributed. People served: ${peopleServed || 0}`
    );
    await transitionDonation(
      (req.params.id as string),
      'DELIVERED_PENDING_PROOF',
      'NGO',
      'Awaiting mandatory proof photos'
    );
    res.json({ message: 'Marked distributed. Status: DELIVERED_PENDING_PROOF' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 12. Upload Proof & Complete Delivery (Mandatory Proof Photos Check)
router.post('/:id/proof', verifyAuth, requireRole(['ngo', 'driver']), requireApprovedDriver, async (req: Request, res: Response): Promise<void> => {
  try {
    const { photos, peopleServed, place, note, consent } = req.body;

    if (!consent) {
      res.status(400).json({
        code: 'CONSENT_REQUIRED',
        message: 'Consent confirmation is mandatory for distribution photos',
      });
      return;
    }

    // SERVER REJECTS COMPLETED UNLESS >= 1 VALID PROOF PHOTO EXISTS
    if (!photos || !Array.isArray(photos) || photos.length === 0) {
      res.status(400).json({
        code: 'PROOF_REQUIRED',
        message: 'Server rejects COMPLETED: At least one proof photo is required',
      });
      return;
    }

    if (photos.length > 5) {
      res.status(400).json({ message: 'Maximum 5 proof photos allowed' });
      return;
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }

    donation.proof = {
      photos,
      peopleServed: Number(peopleServed) || 0,
      place: String(place || ''),
      note: String(note || '').slice(0, 300),
      consent: true,
      uploadedBy: (req as any).user.name || 'NGO Partner',
      uploadedAt: new Date(),
    };
    await donation.save();

    // Now transition to COMPLETED
    await transitionDonation(donation._id.toString(), 'COMPLETED', 'NGO/Driver', 'Proof verified and completed');

    res.json({ message: 'Proof uploaded and delivery marked COMPLETED', donation });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 13. Get Single Donation with Events
router.get('/:id', verifyAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const donation = await Donation.findById(req.params.id)
      .populate('donorId', 'name email phone')
      .populate('claimedByNGO', 'organizationName email phone distributionAddress')
      .populate('assignedDriver', 'name phone')
      .populate('vehicleId');

    if (!donation) {
      res.status(404).json({ error: 'Donation not found' });
      return;
    }

    res.json(donation);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
