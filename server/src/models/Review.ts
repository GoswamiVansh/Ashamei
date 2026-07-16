import mongoose, { Schema, Document, model, models } from 'mongoose';

export interface IReview extends Document {
  name: string;
  role: string;
  organization: string;
  location?: string;
  comment: string;
  rating: number;
  avatarUrl?: string;
  createdAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    name: { type: String, required: true },
    role: { type: String, required: true, default: 'Community Partner' },
    organization: { type: String, required: true, default: 'Village Panchayat' },
    location: { type: String, default: 'India' },
    comment: { type: String, required: true },
    rating: { type: Number, default: 5 },
    avatarUrl: { type: String, default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80' },
  },
  { timestamps: true }
);

export default models.Review || model<IReview>('Review', ReviewSchema);
