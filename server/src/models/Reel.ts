import { isSafeMediaUrl } from '../middleware/validation';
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
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: 'Healthcare' },
    location: { type: String, default: 'India' },
    thumbnailUrl: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    videoUrl: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    externalLink: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    views: { type: String, default: '10K views' },
  },
  { timestamps: true }
);

export default models.Reel || model<IReel>('Reel', ReelSchema);
