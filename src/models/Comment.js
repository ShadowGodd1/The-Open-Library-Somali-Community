import mongoose from 'mongoose';

const CommentSchema = new mongoose.Schema({
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
    required: [true, 'Material ID is required'],
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  text: {
    type: String,
    trim: true,
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  userName: {
    type: String,
    required: [true, 'User name is required'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Ensure a user can only have one comment/rating per material
CommentSchema.index({ materialId: 1, userId: 1 }, { unique: true });

// Create the model only if it doesn't exist already
export default mongoose.models.Comment || mongoose.model('Comment', CommentSchema);
