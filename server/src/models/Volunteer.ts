import mongoose, { Document, Schema } from 'mongoose';

export interface IVolunteer extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  interests: string[];
  experience?: string;
  availability: string;
  message?: string;
  createdAt: Date;
}

const VolunteerSchema = new Schema<IVolunteer>({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  interests: [{ type: String }],
  experience: { type: String },
  availability: { type: String, required: true },
  message: { type: String },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model<IVolunteer>('Volunteer', VolunteerSchema);
