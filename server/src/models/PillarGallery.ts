import { isSafeMediaUrl } from '../middleware/validation';
import { Schema, model, models, type Document } from 'mongoose';

export const MAX_GALLERY_PHOTOS = 24;

export interface IPillarGalleryPhoto {
  url: string;
  alt: string;
}

export interface IPillarGallery extends Document {
  pillar: string;
  images: IPillarGalleryPhoto[];
  createdAt: Date;
  updatedAt: Date;
}

/** Uploads, http(s) links, and the site's bundled field photos (the shipped defaults). */
export const isGalleryImageUrl = (value: string) =>
  Boolean(value) && (isSafeMediaUrl(value) || /^\/source-images\/[A-Za-z0-9._-]+$/.test(value));

const PhotoSchema = new Schema<IPillarGalleryPhoto>(
  {
    url: { type: String, required: true, validate: { validator: isGalleryImageUrl, message: 'Use an http(s) URL or uploaded image path.' } },
    alt: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { _id: false }
);

/**
 * One document per thematic pillar holding its Field Photo Gallery in display
 * order. A pillar with no document shows the site's default photos.
 */
const PillarGallerySchema = new Schema<IPillarGallery>(
  {
    pillar: { type: String, required: true, unique: true, index: true },
    images: {
      type: [PhotoSchema],
      default: [],
      validate: { validator: (images: unknown[]) => images.length <= MAX_GALLERY_PHOTOS, message: `A gallery can hold up to ${MAX_GALLERY_PHOTOS} photos.` },
    },
  },
  { timestamps: true }
);

export default models.PillarGallery || model<IPillarGallery>('PillarGallery', PillarGallerySchema);
