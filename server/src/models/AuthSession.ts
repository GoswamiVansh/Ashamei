import { Schema, model } from 'mongoose';
const schema = new Schema({
  _id: { type: String, required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  authVersion: { type: Number, default: 0 },
  refreshHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { timestamps: true });
export default model('AuthSession', schema);
