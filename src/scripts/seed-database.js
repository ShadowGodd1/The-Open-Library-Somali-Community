// This script seeds the database with initial data
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { sampleMaterials, userContributions } = require('../app/api/data/materials');

// MongoDB connection
const MONGODB_URI = 'mongodb+srv://shadowgodd:Hi1iTLuKiPWZtbWm@somali-community-librar.8va9ean.mongodb.net/somali-library?retryWrites=true&w=majority&appName=somali-community-library';

// Models (defined inline for script independence)
const UserSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: String,
  password: String,
  role: String,
  favorites: [mongoose.Schema.Types.ObjectId],
  downloads: [mongoose.Schema.Types.ObjectId],
  createdAt: Date,
  updatedAt: Date,
});

const MaterialSchema = new mongoose.Schema({
  title: String,
  author: String,
  description: String,
  categories: [String],
  language: String,
  year: String,
  thumbnail_url: String,
  file_url: String,
  format: String,
  pages: Number,
  duration: String,
  contributors: [String],
  tags: [String],
  downloads: Number,
  views: Number,
  rating: Number,
  submittedBy: mongoose.Schema.Types.ObjectId,
  status: String,
  createdAt: Date,
  updatedAt: Date,
});

const ContributionSchema = new mongoose.Schema({
  userId: mongoose.Schema.Types.ObjectId,
  materialId: mongoose.Schema.Types.ObjectId,
  type: String,
  title: String,
  author: String,
  description: String,
  category: String,
  language: String,
  year: String,
  file_url: String,
  status: String,
  reviewedBy: mongoose.Schema.Types.ObjectId,
  reviewNotes: String,
  submittedAt: Date,
  reviewedAt: Date,
});

// Create models
const User = mongoose.model('User', UserSchema);
const Material = mongoose.model('Material', MaterialSchema);
const Contribution = mongoose.model('Contribution', ContributionSchema);

// Sample users
const users = [
  {
    firstName: 'John',
    lastName: 'Doe',
    email: 'user@example.com',
    password: 'password123',
    role: 'user',
  },
  {
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    password: 'admin123',
    role: 'admin',
  },
];

// Seed function
async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Material.deleteMany({});
    await Contribution.deleteMany({});
    console.log('Cleared existing data');

    // Create users with hashed passwords
    const createdUsers = [];
    for (const user of users) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(user.password, salt);

      const newUser = await User.create({
        ...user,
        password: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      createdUsers.push(newUser);
      console.log(`Created user: ${user.email}`);
    }

    // Create materials
    const createdMaterials = [];
    for (const material of sampleMaterials) {
      // Assign a random user as submitter
      const submittedBy = createdUsers[Math.floor(Math.random() * createdUsers.length)]._id;

      const newMaterial = await Material.create({
        ...material,
        submittedBy,
        status: 'approved',
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      createdMaterials.push(newMaterial);
      console.log(`Created material: ${material.title}`);
    }

    // Create contributions
    for (const contribution of userContributions) {
      // Map string IDs to ObjectIds
      const userId = createdUsers.find(u => u.role === 'user')._id;
      const materialId = contribution.materialId
        ? createdMaterials[parseInt(contribution.materialId) - 1]._id
        : null;

      await Contribution.create({
        ...contribution,
        userId,
        materialId,
        submittedAt: new Date(contribution.submittedAt),
        reviewedAt: contribution.approvedAt ? new Date(contribution.approvedAt) : null,
      });

      console.log(`Created contribution: ${contribution.title}`);
    }

    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    // Close the connection
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  }
}

// Run the seed function
seedDatabase();
