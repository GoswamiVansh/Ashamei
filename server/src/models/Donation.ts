import mongoose, { Document, Schema } from 'mongoose';

export interface IDonation extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  amount: number;
  frequency: 'one-time' | 'monthly' | 'quarterly' | 'annually';
  program?: string;
  message?: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
}

const DonationSchema = new Schema<IDonation>({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  amount: { type: Number, required: true, min: 1 },
  frequency: { type: String, enum: ['one-time', 'monthly', 'quarterly', 'annually'], default: 'one-time' },
  program: { type: String, trim: true },
  message: { type: String },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IDonation>('Donation', DonationSchema);
