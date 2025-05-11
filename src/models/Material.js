import mongoose from 'mongoose';

const MaterialSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
  },
  author: {
    type: String,
    required: [true, 'Author is required'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
  },
  categories: {
    type: [String],
    required: [true, 'At least one category is required'],
    enum: ['Books', 'Manuscripts', 'Audio', 'Research', 'Poetry', 'History', 'Education', 'Culture', 'Language', 'Literature', 'Social Science', 'Music', 'Anthropology'],
  },
  language: {
    type: String,
    required: [true, 'Language is required'],
    enum: ['Somali', 'English', 'Arabic', 'Other'],
  },
  year: {
    type: String,
    trim: true,
  },
  thumbnail_url: {
    type: String,
  },
  file_url: {
    type: String,
  },
  format: {
    type: String,
    enum: ['PDF', 'DOCX', 'MP3', 'MP4', 'Other'],
  },
  pages: {
    type: Number,
  },
  duration: {
    type: String, // For audio/video materials
  },
  contributors: {
    type: [String],
  },
  tags: {
    type: [String],
  },
  downloads: {
    type: Number,
    default: 0,
  },
  views: {
    type: Number,
    default: 0,
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
  },
  submittedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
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

// Add text index for search functionality
MaterialSchema.index({ 
  title: 'text', 
  author: 'text', 
  description: 'text',
  tags: 'text'
});

// Create the model only if it doesn't exist already
export default mongoose.models.Material || mongoose.model('Material', MaterialSchema);
