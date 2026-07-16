import mongoose, { Document, Schema } from 'mongoose';

export interface IProgram extends Document {
  title: string;
  slug: string;
  icon: string;
  shortDescription: string;
  fullDescription: string;
  activities: string[];
  impact: {
    metric: string;
    value: string;
  }[];
  image?: string;
  order: number;
  active: boolean;
  createdAt: Date;
}

const ProgramSchema = new Schema<IProgram>({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, trim: true },
  icon: { type: String, required: true },
  shortDescription: { type: String, required: true },
  fullDescription: { type: String, required: true },
  activities: [{ type: String }],
  impact: [{
    metric: { type: String },
    value: { type: String }
  }],
  image: { type: String },
  order: { type: Number, default: 0 },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IProgram>('Program', ProgramSchema);
