import { Router, Response } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { verifyToken, AuthRequest } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { firebaseAuth } from "../config/firebase";
import User from "../models/User";
import InviteCode from "../models/InviteCode";
import Notification from "../models/Notification";
import { sendUserUpdate } from "../socket";

const router = Router();

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { code: "TOO_MANY_REQUESTS", message: "Too many registration attempts. Please try again later." },
  standardHeaders: true,
  legacyHeaders: false,
});

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const registerSchema = z.object({
  firebaseUid: z.string().min(1),
  email: z.string().email(),
  name: z.string().min(1).max(200),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian phone number").optional(),
  role: z.enum(["donor", "ngo", "driver"]),
  organizationName: z.string().optional(),
  organizationType: z.string().optional(),
  address: z.string().optional(),
  distributionAddress: z.string().optional(),
  serviceRadiusKm: z.number().positive().optional(),
  location: z
    .object({
      type: z.literal("Point"),
      coordinates: z.tuple([z.number(), z.number()]),
    })
    .optional(),
  ngoId: z.string().optional(),
  requestedNgoId: z.string().optional(),
  inviteCode: z.string().optional(),
  drivingLicence: z.string().optional(),
  vehicleType: z.enum(["bike", "auto", "van"]).optional(),
  consentTimestamp: z.string().datetime().optional(),
  consentPolicyVersion: z.string().optional(),
  preferredLanguage: z.string().optional(),
});

// ---------------------------------------------------------------------------
// GET /verified-ngos (Public listing for driver registration)
// ---------------------------------------------------------------------------

router.get("/verified-ngos", async (_req, res: Response): Promise<void> => {
  try {
    const ngos = await User.find({
      role: "ngo",
      $or: [{ isVerified: true }, { verified: true }],
    }).select("_id name organizationName address distributionAddress");
    res.json(ngos);
  } catch (err: any) {
    res.status(500).json({ code: "INTERNAL_ERROR", error: err.message });
  }
});

// ---------------------------------------------------------------------------
// POST /register
// ---------------------------------------------------------------------------

router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const data = req.body;

      const existingUid = await User.findOne({ firebaseUid: data.firebaseUid });
      if (existingUid) {
        res.status(409).json({ code: "USER_ALREADY_EXISTS" });
        return;
      }

      // Check duplicate email
      const existingEmail = await User.findOne({ email: data.email.toLowerCase() });
      if (existingEmail) {
        res.status(409).json({ code: "DUPLICATE_EMAIL", message: "Email already registered" });
        return;
      }

      // Check duplicate phone
      if (data.phone) {
        const existingPhone = await User.findOne({ phone: data.phone });
        if (existingPhone) {
          res.status(409).json({ code: "DUPLICATE_PHONE", message: "Phone number already registered" });
          return;
        }
      }

      let resolvedNgoId = data.requestedNgoId;
      let usedInviteCode: string | undefined = undefined;

      if (data.role === "driver") {
        if (!data.phone) {
          res.status(400).json({ code: "PHONE_REQUIRED", message: "Phone number is required for delivery partners" });
          return;
        }

        if (data.inviteCode) {
          const codeUpper = data.inviteCode.trim().toUpperCase();
          const invite = await InviteCode.findOne({ code: codeUpper, isRevoked: false });
          if (!invite) {
            res.status(400).json({ code: "INVALID_INVITE_CODE", message: "Invite code is invalid or revoked" });
            return;
          }
          if (invite.expiresAt && invite.expiresAt < new Date()) {
            res.status(400).json({ code: "EXPIRED_INVITE_CODE", message: "Invite code has expired" });
            return;
          }
          resolvedNgoId = invite.ngoId.toString();
          usedInviteCode = invite.code;
          invite.usedCount += 1;
          await invite.save();
        } else if (data.requestedNgoId) {
          const ngo = await User.findOne({
            _id: data.requestedNgoId,
            role: "ngo",
            $or: [{ isVerified: true }, { verified: true }],
          });
          if (!ngo) {
            res.status(400).json({
              code: "NGO_NOT_VERIFIED",
              message: "Selected NGO is unverified or does not exist",
            });
            return;
          }
        } else {
          res.status(400).json({
            code: "NGO_REQUIRED",
            message: "Driver must select an NGO or provide an invite code",
          });
          return;
        }
      }

      const user = await User.create({
        ...data,
        email: data.email.toLowerCase(),
        requestedNgoId: resolvedNgoId,
        inviteCodeUsed: usedInviteCode,
        driverStatus: data.role === "driver" ? "PENDING_NGO_APPROVAL" : undefined,
        consentTimestamp: data.consentTimestamp
          ? new Date(data.consentTimestamp)
          : new Date(),
        consentPolicyVersion: data.consentPolicyVersion || "1.0",
      });

      if (data.role === "driver" && resolvedNgoId) {
        await Notification.create({
          userId: resolvedNgoId,
          code: "DRIVER_JOIN_REQUEST",
          params: { driverName: user.name, driverId: user._id },
        });
        sendUserUpdate(resolvedNgoId.toString(), "driver_request_created", {
          driverId: user._id,
          driverName: user.name,
          inviteCodeUsed: !!usedInviteCode,
        });
      }

      res.status(201).json({ code: "USER_CREATED", user });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[auth] Registration error:", message);
      res.status(500).json({ code: "INTERNAL_ERROR" });
    }
  }
);

// ---------------------------------------------------------------------------
// POST /login
// ---------------------------------------------------------------------------

router.post(
  "/login",
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ code: "AUTH_NOT_AUTHENTICATED" });
        return;
      }

      const user = await User.findOne({ firebaseUid: req.user.uid });
      if (!user) {
        res.status(404).json({ code: "USER_NOT_FOUND" });
        return;
      }

      res.json({ code: "LOGIN_SUCCESS", user });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[auth] Login error:", message);
      res.status(500).json({ code: "INTERNAL_ERROR" });
    }
  }
);

// ---------------------------------------------------------------------------
// GET /me
// ---------------------------------------------------------------------------

router.get(
  "/me",
  verifyToken,
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ code: "AUTH_NOT_AUTHENTICATED" });
        return;
      }

      const user = await User.findOne({ firebaseUid: req.user.uid });
      if (!user) {
        res.status(404).json({ code: "USER_NOT_FOUND" });
        return;
      }

      res.json({ code: "USER_FETCHED", user });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[auth] Fetch user error:", message);
      res.status(500).json({ code: "INTERNAL_ERROR" });
    }
  }
);

export default router;
