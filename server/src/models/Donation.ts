import mongoose, { Document, Schema } from 'mongoose';

export interface IDonation extends Document {
  userId?: mongoose.Types.ObjectId;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  pan?: string;
  amount: number;
  currency: string;
  frequency: 'one-time' | 'monthly' | 'quarterly' | 'annually';
  program?: string;
  message?: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  paymentMethod?: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  recurringDonationId?: mongoose.Types.ObjectId;
  completedAt?: Date;
  createdAt: Date;
}

const DonationSchema = new Schema<IDonation>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  // Indian Permanent Account Number — optional, stored uppercased for 80G receipts.
  pan: { type: String, trim: true, uppercase: true },
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, default: 'INR', trim: true },
  frequency: { type: String, enum: ['one-time', 'monthly', 'quarterly', 'annually'], default: 'one-time' },
  program: { type: String, trim: true },
  message: { type: String },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'cancelled', 'refunded'], default: 'pending' },
  paymentMethod: { type: String, trim: true },
  gatewayOrderId: { type: String, trim: true },
  gatewayPaymentId: { type: String, trim: true },
  recurringDonationId: { type: Schema.Types.ObjectId, ref: 'RecurringDonation' },
  completedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

// Compound index for efficient donor-facing queries
DonationSchema.index({ userId: 1, createdAt: -1 });
DonationSchema.index({ status: 1 });
DonationSchema.index({ program: 1 });

export default mongoose.model<IDonation>('Donation', DonationSchema);
