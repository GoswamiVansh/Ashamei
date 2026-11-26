import mongoose, { Document, Schema } from 'mongoose';
import crypto from 'crypto';

export interface INewsletter extends Document {
  email: string;
  subscribedAt: Date;
  active: boolean;
  /** Opaque token used for one-click unsubscribe links in emails. */
  unsubscribeToken: string;
  /** Where the subscription came from, for light reporting. */
  source: string;
  unsubscribedAt?: Date;
}

const NewsletterSchema = new Schema<INewsletter>({
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  subscribedAt: { type: Date, default: Date.now },
  active: { type: Boolean, default: true },
  unsubscribeToken: {
    type: String,
    unique: true,
    index: true,
    default: () => crypto.randomBytes(24).toString('hex'),
  },
  source: { type: String, trim: true, default: 'footer' },
  unsubscribedAt: { type: Date },
});

export default mongoose.model<INewsletter>('Newsletter', NewsletterSchema);
