import { isSafeMediaUrl } from '../middleware/validation';
import { Schema, model, models, type Document } from 'mongoose';

export interface IBlogBanner extends Document {
  key: string;
  backgroundImage: string;
  mainImage: string;
  sideImageOne: string;
  sideImageTwo: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Singleton document (key: 'blog-banner') holding the imagery for the
 * /blogs hero banner so an admin can swap it without a redeploy.
 */
const BlogBannerSchema = new Schema<IBlogBanner>(
  {
    key: { type: String, default: 'blog-banner', unique: true, index: true },
    backgroundImage: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    mainImage: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    sideImageOne: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
    sideImageTwo: { type: String, validate: { validator: isSafeMediaUrl, message: 'Use an http(s) URL or uploaded file path.' }, default: '' },
  },
  { timestamps: true }
);

export default models.BlogBanner || model<IBlogBanner>('BlogBanner', BlogBannerSchema);
