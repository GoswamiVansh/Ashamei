import mongoose, { Schema, Document, model, models } from 'mongoose';

export interface IReel extends Document {
  title: string;
  category: string;
  location?: string;
  thumbnailUrl: string;
  videoUrl?: string;
  externalLink?: string;
  views?: string;
  createdAt: Date;
}

const ReelSchema = new Schema<IReel>(
  {
    title: { type: String, required: true },
    category: { type: String, required: true, default: 'Healthcare' },
    location: { type: String, default: 'India' },
    thumbnailUrl: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    externalLink: { type: String, default: '' },
    views: { type: String, default: '10K views' },
  },
  { timestamps: true }
);

export default models.Reel || model<IReel>('Reel', ReelSchema);
