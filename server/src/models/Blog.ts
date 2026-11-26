import { Schema, model, models, type Document } from 'mongoose';

export enum StatusEnum {
  Draft = 'draft',
  Pending = 'pending',
  Approved = 'approved',
  Rejected = 'rejected',
  Deleted = 'deleted',
}

export interface IBlog extends Document {
  title: string;
  slug: string;
  category: string;
  content: string;
  impactPillar: string;
  tags: string[];
  featuredImage?: { url: string; key?: string } | null;
  attachments: { key: string; name: string; size: number }[];
  author: Schema.Types.ObjectId;
  likes: Schema.Types.ObjectId[];
  status: StatusEnum;
  approvedAt?: Date;
  /** Set once subscribers have been emailed about this blog, so it never repeats. */
  notifiedAt?: Date;
  isFeatured: boolean;
  metaDescription?: string;
  excerpt?: string;
  totalLikes: number;
  totalComments: number;
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema = new Schema<IBlog>(
  {
    title: {
      type: String,
      required: [true, 'Title required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      index: true,
      unique: true,
    },
    category: {
      type: String,
      required: [true, 'Category required'],
      trim: true,
    },
    content: {
      type: String,
      required: [true, 'Content required'],
    },
    impactPillar: {
      type: String,
      required: [true, 'Impact pillar required'],
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    featuredImage: {
      url: { type: String },
      key: { type: String },
    },
    attachments: {
      type: [{ key: { type: String, required: true }, name: { type: String, required: true }, size: { type: Number, required: true } }],
      default: [],
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    status: {
      type: String,
      enum: Object.values(StatusEnum),
      default: StatusEnum.Pending,
    },
    approvedAt: {
      type: Date,
    },
    notifiedAt: {
      type: Date,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    metaDescription: {
      type: String,
      trim: true,
    },
    excerpt: {
      type: String,
      trim: true,
    },
    totalLikes: {
      type: Number,
      default: 0,
    },
    totalComments: {
      type: Number,
      default: 0,
    },
  },
  { minimize: true, timestamps: true }
);

export default models.Blog || model<IBlog>('Blog', BlogSchema);
