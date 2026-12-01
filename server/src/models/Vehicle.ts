import mongoose, { Schema, Document } from "mongoose";

export const VEHICLE_TYPES = ["bike", "auto", "van"] as const;

export interface IVehicle extends Document {
  ngoId: mongoose.Types.ObjectId;
  type: (typeof VEHICLE_TYPES)[number];
  registrationNumber: string;
  capacityKg: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const VehicleSchema = new Schema<IVehicle>(
  {
    ngoId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, enum: VEHICLE_TYPES, required: true },
    registrationNumber: { type: String, required: true, unique: true },
    capacityKg: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model<IVehicle>("Vehicle", VehicleSchema);
