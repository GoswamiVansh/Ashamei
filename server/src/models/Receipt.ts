import mongoose, { Document, Schema } from 'mongoose';

export interface IReceipt extends Document {
  donationId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  receiptNumber: string;
  issueDate: Date;
  documentUrl?: string;
  status: 'generated' | 'sent' | 'void';
  createdAt: Date;
}

const ReceiptSchema = new Schema<IReceipt>(
  {
    donationId: { type: Schema.Types.ObjectId, ref: 'Donation', required: true, index: true },
    // Optional: a receipt can be issued for a guest (accountless) donation too.
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    issueDate: { type: Date, required: true, default: Date.now },
    documentUrl: { type: String, trim: true },
    status: { type: String, enum: ['generated', 'sent', 'void'], default: 'generated' },
  },
  { timestamps: true }
);

export default mongoose.model<IReceipt>('Receipt', ReceiptSchema);
