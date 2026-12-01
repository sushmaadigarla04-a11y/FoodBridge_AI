import mongoose, { Schema, Document } from 'mongoose';

export const FOOD_TYPES = [
  'cooked_rice',
  'curry',
  'bread_bakery',
  'dairy',
  'sweets',
  'snacks',
  'fruit',
  'packaged',
] as const;
export type FoodType = (typeof FOOD_TYPES)[number];

export const STORAGE_TEMPS = ['hot_held', 'room_temp', 'refrigerated'] as const;
export type StorageTemp = (typeof STORAGE_TEMPS)[number];

export const PACKAGING_TYPES = ['sealed', 'covered', 'open'] as const;
export type PackagingType = (typeof PACKAGING_TYPES)[number];

export const SAFETY_STATUSES = ['FRESH', 'NEAR_EXPIRY', 'SPOILED'] as const;
export type SafetyStatus = (typeof SAFETY_STATUSES)[number];

export const DONATION_STATUSES = [
  'PENDING',
  'ASSESSED',
  'LISTED',
  'CLAIMED',
  'DISPATCHED',
  'EN_ROUTE_TO_DONOR',
  'PICKED_UP',
  'EN_ROUTE_TO_DISTRIBUTION',
  'ARRIVED',
  'DISTRIBUTED',
  'DELIVERED_PENDING_PROOF',
  'COMPLETED',
  'CANCELLED',
  'EXPIRED',
  'REJECTED_UNSAFE',
] as const;
export type DonationStatus = (typeof DONATION_STATUSES)[number];

export interface IDonationEvent {
  status: DonationStatus;
  timestamp: Date;
  actor: string;
  note?: string;
}

export interface IProofData {
  photos: string[];
  peopleServed: number;
  place: string;
  note?: string;
  consent: boolean;
  uploadedBy: string;
  uploadedAt: Date;
}

export interface IDonation extends Document {
  foodName: string;
  foodType: FoodType;
  weightKg: number;
  servings: number;
  cookedAt: Date;
  bestBefore: Date;
  storageTemp: StorageTemp;
  packaging: PackagingType;
  pickupAddress: string;
  pickupLocation: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  phone: string;
  photos: string[];
  safetyDeclaration: boolean;

  // Assessment result
  assessment: {
    status: SafetyStatus;
    safeHoursRemaining: number;
    confidence: number;
    reasonCode: string;
    assessedAt: Date;
  };

  status: DonationStatus;
  donorId: mongoose.Types.ObjectId;
  claimedByNGO?: mongoose.Types.ObjectId;
  assignedDriver?: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  vehicleRecommendation?: string;

  // Pickup OTP
  pickupOtpHash?: string;
  pickupOtpExpiresAt?: Date;
  pickupOtpAttempts: number;

  // Arrival OTP
  arrivalOtpHash?: string;
  arrivalOtpExpiresAt?: Date;
  arrivalOtpAttempts: number;

  // Proof
  proof?: IProofData;

  // Event Log
  events: IDonationEvent[];

  createdAt: Date;
  updatedAt: Date;
}

const DonationSchema = new Schema<IDonation>(
  {
    foodName: { type: String, required: true, trim: true },
    foodType: { type: String, enum: FOOD_TYPES, required: true },
    weightKg: { type: Number, required: true, min: 0.1 },
    servings: { type: Number, required: true, min: 1 },
    cookedAt: { type: Date, required: true },
    bestBefore: { type: Date, required: true },
    storageTemp: { type: String, enum: STORAGE_TEMPS, required: true },
    packaging: { type: String, enum: PACKAGING_TYPES, required: true },
    pickupAddress: { type: String, required: true },
    pickupLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },
    phone: { type: String, required: true },
    photos: {
      type: [String],
      validate: [(val: string[]) => val.length >= 1 && val.length <= 3, '1 to 3 photos required'],
    },
    safetyDeclaration: { type: Boolean, required: true, default: false },

    assessment: {
      status: { type: String, enum: SAFETY_STATUSES, required: true },
      safeHoursRemaining: { type: Number, required: true },
      confidence: { type: Number, required: true },
      reasonCode: { type: String, required: true },
      assessedAt: { type: Date, default: Date.now },
    },

    status: {
      type: String,
      enum: DONATION_STATUSES,
      default: 'PENDING',
      index: true,
    },
    donorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    claimedByNGO: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    assignedDriver: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    vehicleRecommendation: { type: String },

    pickupOtpHash: { type: String, select: false },
    pickupOtpExpiresAt: { type: Date },
    pickupOtpAttempts: { type: Number, default: 0 },

    arrivalOtpHash: { type: String, select: false },
    arrivalOtpExpiresAt: { type: Date },
    arrivalOtpAttempts: { type: Number, default: 0 },

    proof: {
      photos: [String],
      peopleServed: Number,
      place: String,
      note: String,
      consent: Boolean,
      uploadedBy: String,
      uploadedAt: Date,
    },

    events: [
      {
        status: { type: String, enum: DONATION_STATUSES, required: true },
        timestamp: { type: Date, default: Date.now },
        actor: { type: String, required: true },
        note: { type: String },
      },
    ],
  },
  { timestamps: true }
);

// 2dsphere index for geospatial proximity queries
DonationSchema.index({ pickupLocation: '2dsphere' });

export const Donation = mongoose.model<IDonation>('Donation', DonationSchema);
export default Donation;
