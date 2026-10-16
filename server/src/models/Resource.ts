import { isSafeMediaUrl } from '../middleware/validation';
import mongoose, { Schema, Document, model, models } from 'mongoose';

export interface IResource extends Document {
  title: string;
  resourceType: 'media' | 'award' | 'financial' | 'annual_report' | 'policy' | 'blog';
  dateOrYear?: string;
  summaryOrDescription?: string;
  categoryOrTier?: string;
  outletOrSource?: string;
  externalUrl?: string;
  fileUrl?: string;
  createdAt: Date;
}

const ResourceSchema = new Schema<IResource>(
  {
    title: { type: String, required: true, trim: true },
    resourceType: {
      type: String,
      required: true,
      enum: ['media', 'award', 'financial', 'annual_report', 'policy', 'blog'],
      default: 'media',
    },
    dateOrYear: { type: String, default: '2025' },
    summaryOrDescription: { type: String, default: '' },
    categoryOrTier: { type: String, default: 'General' },
    outletOrSource: { type: String, default: 'Ashamei Foundation' },
    externalUrl: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    fileUrl: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
  },
  { timestamps: true }
);

export default models.Resource || model<IResource>('Resource', ResourceSchema);
