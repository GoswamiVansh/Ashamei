import mongoose, { Document, Schema } from 'mongoose';

export interface IBeneficiaryApplication extends Document {
  name: string;
  email: string;
  phone: string;
  pillar: string;
  description: string;
  status: 'Pending' | 'Reviewed' | 'Approved' | 'Rejected';
  createdAt: Date;
  updatedAt: Date;
}

const BeneficiaryApplicationSchema = new Schema<IBeneficiaryApplication>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  pillar: { 
    type: String, 
    required: true,
    enum: ['Health', 'Education', 'Livelihood', 'Financial Assistance', 'Other']
  },
  description: { type: String, required: true },
  status: { 
    type: String, 
    default: 'Pending',
    enum: ['Pending', 'Reviewed', 'Approved', 'Rejected']
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

BeneficiaryApplicationSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

export default mongoose.model<IBeneficiaryApplication>('BeneficiaryApplication', BeneficiaryApplicationSchema);
