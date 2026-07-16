import mongoose, { Document, Schema } from 'mongoose';

export interface IPartnership extends Document {
  orgName: string;
  orgType: string;
  contactName: string;
  email: string;
  phone: string;
  website?: string;
  focusAreas: string[];
  scope: string;
  message?: string;
  createdAt: Date;
}

const PartnershipSchema = new Schema<IPartnership>({
  orgName: { type: String, required: true, trim: true },
  orgType: { type: String, required: true, trim: true },
  contactName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  website: { type: String, trim: true },
  focusAreas: [{ type: String }],
  scope: { type: String, required: true },
  message: { type: String },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IPartnership>('Partnership', PartnershipSchema);
