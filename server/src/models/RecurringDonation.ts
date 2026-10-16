import mongoose, { Document, Schema } from 'mongoose';

export interface IRecurringDonation extends Document {
  userId: mongoose.Types.ObjectId;
  program?: string;
  amount: number;
  currency: string;
  frequency: 'monthly' | 'quarterly' | 'annually';
  status: 'active' | 'paused' | 'cancelled' | 'expired';
  providerSubscriptionId?: string;
  paymentMethodSummary?: string;
  startDate: Date;
  nextPaymentDate?: Date;
  endDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RecurringDonationSchema = new Schema<IRecurringDonation>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    program: { type: String, trim: true },
    amount: { type: Number, required: true, min: 1 },
    currency: { type: String, default: 'INR', trim: true },
    frequency: { type: String, enum: ['monthly', 'quarterly', 'annually'], required: true },
    status: { type: String, enum: ['active', 'paused', 'cancelled', 'expired'], default: 'active' },
    providerSubscriptionId: { type: String, trim: true },
    paymentMethodSummary: { type: String, trim: true },
    startDate: { type: Date, required: true, default: Date.now },
    nextPaymentDate: { type: Date },
    endDate: { type: Date },
  },
  { timestamps: true }
);

RecurringDonationSchema.index({ userId: 1, status: 1 });

export default mongoose.model<IRecurringDonation>('RecurringDonation', RecurringDonationSchema);
