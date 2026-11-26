import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentTransaction extends Document {
  donationId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  provider: string;
  providerTransactionId?: string;
  amount: number;
  currency: string;
  status: 'initiated' | 'successful' | 'failed' | 'refunded';
  paymentMethod?: string;
  providerData?: Record<string, unknown>;
  refundId?: string;
  refundAmount?: number;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    donationId: { type: Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    // Optional: guest donors have no account, but the payment is still recorded.
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    provider: { type: String, required: true, trim: true },
    providerTransactionId: { type: String, trim: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR', trim: true },
    status: { type: String, enum: ['initiated', 'successful', 'failed', 'refunded'], default: 'initiated' },
    paymentMethod: { type: String, trim: true },
    providerData: { type: Schema.Types.Mixed },
    refundId: { type: String, trim: true },
    refundAmount: { type: Number, min: 0 },
  },
  { timestamps: true }
);

PaymentTransactionSchema.index({ providerTransactionId: 1 });

export default mongoose.model<IPaymentTransaction>('PaymentTransaction', PaymentTransactionSchema);
