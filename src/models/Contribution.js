import mongoose from 'mongoose';

const ContributionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
  },
  materialId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Material',
  },
  type: {
    type: String,
    enum: ['upload', 'suggestion'],
    required: [true, 'Contribution type is required'],
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  author: {
    type: String,
    trim: true,
  },
  description: {
    type: String,
  },
  category: {
    type: String,
    enum: ['Books', 'Manuscripts', 'Audio', 'Research', 'Poetry', 'History', 'Education', 'Culture', 'Language', 'Literature', 'Social Science', 'Music', 'Anthropology'],
  },
  language: {
    type: String,
    enum: ['Somali', 'English', 'Arabic', 'Other'],
  },
  year: {
    type: String,
    trim: true,
  },
  file_url: {
    type: String,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewNotes: {
    type: String,
  },
  submittedAt: {
    type: Date,
    default: Date.now,
  },
  reviewedAt: {
    type: Date,
  },
});

// Create the model only if it doesn't exist already
export default mongoose.models.Contribution || mongoose.model('Contribution', ContributionSchema);
