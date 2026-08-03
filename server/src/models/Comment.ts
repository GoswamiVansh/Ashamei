import { Schema, model, models, type Document } from 'mongoose';

export interface IComment extends Document {
  blogId: Schema.Types.ObjectId;
  user: Schema.Types.ObjectId;
  text: string;
  createdAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    blogId: {
      type: Schema.Types.ObjectId,
      ref: 'Blog',
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { minimize: true, timestamps: true }
);

CommentSchema.index({ blogId: 1, createdAt: -1 });

export default models.Comment || model<IComment>('Comment', CommentSchema);
