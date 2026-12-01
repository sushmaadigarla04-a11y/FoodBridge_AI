import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  firebaseUid: string;
  email: string;
  name: string;
  phone?: string;
  role: 'donor' | 'ngo' | 'driver' | 'admin';

  // NGO-specific
  organizationName?: string;
  organizationType?: string;
  address?: string;
  distributionAddress?: string;
  serviceRadiusKm?: number;
  location?: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  verified?: boolean;
  isVerified?: boolean;
  verifiedAt?: Date;
  verifiedBy?: mongoose.Types.ObjectId;

  // Driver-specific
  ngoId?: mongoose.Types.ObjectId;
  requestedNgoId?: mongoose.Types.ObjectId;
  vehicleId?: mongoose.Types.ObjectId;
  driverStatus?: 'PENDING_NGO_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string;
  inviteCodeUsed?: string;
  drivingLicence?: string;
  vehicleType?: string;
  isOnline?: boolean;
  isActive?: boolean;
  lastLocation?: {
    type: 'Point';
    coordinates: [number, number];
  };
  lastLocationAt?: Date;

  // Consent
  consentTimestamp?: Date;
  consentPolicyVersion?: string;

  preferredLanguage?: string;

  createdAt: Date;
  updatedAt: Date;
}

const PointSchema = new Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const UserSchema = new Schema<IUser>(
  {
    firebaseUid: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    phone: { type: String },
    role: {
      type: String,
      enum: ['donor', 'ngo', 'driver', 'admin'],
      required: true,
    },

    // NGO
    organizationName: { type: String },
    organizationType: { type: String },
    address: { type: String },
    distributionAddress: { type: String },
    serviceRadiusKm: { type: Number, default: 15 },
    location: { type: PointSchema },
    verified: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },

    // Driver
    ngoId: { type: Schema.Types.ObjectId, ref: 'User' },
    requestedNgoId: { type: Schema.Types.ObjectId, ref: 'User' },
    vehicleId: { type: Schema.Types.ObjectId, ref: 'Vehicle' },
    driverStatus: {
      type: String,
      enum: ['PENDING_NGO_APPROVAL', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: function (this: IUser) {
        return this.role === 'driver' ? 'PENDING_NGO_APPROVAL' : undefined;
      },
    },
    rejectionReason: { type: String },
    inviteCodeUsed: { type: String },
    drivingLicence: { type: String },
    vehicleType: { type: String },
    isOnline: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    lastLocation: { type: PointSchema },
    lastLocationAt: { type: Date },

    // Consent
    consentTimestamp: { type: Date },
    consentPolicyVersion: { type: String },

    preferredLanguage: { type: String, default: 'en' },
  },
  { timestamps: true }
);

UserSchema.pre('save', function (next) {
  if (this.isModified('verified') && this.verified !== undefined) {
    this.isVerified = this.verified;
  } else if (this.isModified('isVerified') && this.isVerified !== undefined) {
    this.verified = this.isVerified;
  }
  next();
});

UserSchema.index({ location: '2dsphere' });
UserSchema.index({ lastLocation: '2dsphere' });

export const User = mongoose.model<IUser>('User', UserSchema);
export default User;
