import mongoose, { Document, Schema } from 'mongoose';

export interface ICsr extends Document {
  companyName: string;
  cin?: string;
  contactPerson: string;
  designation?: string;
  email: string;
  phone: string;
  budget: string;
  csrPillars: string[];
  notes: string;
  createdAt: Date;
}

const CsrSchema = new Schema<ICsr>({
  companyName: { type: String, required: true, trim: true },
  cin: { type: String, trim: true },
  contactPerson: { type: String, required: true, trim: true },
  designation: { type: String, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  budget: { type: String, required: true },
  csrPillars: [{ type: String }],
  notes: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<ICsr>('Csr', CsrSchema);
