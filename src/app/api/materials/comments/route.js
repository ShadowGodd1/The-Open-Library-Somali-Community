import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Comment from '@/models/Comment';
import Material from '@/models/Material';
import User from '@/models/User';
import { getCurrentUser, isAuthenticated } from '@/lib/auth';
import mongoose from 'mongoose';

// GET comments for a material
export async function GET(request) {
  try {
    // Get materialId from query params
    const { searchParams } = new URL(request.url);
    const materialId = searchParams.get('materialId');
    
    if (!materialId) {
      return NextResponse.json(
        { success: false, error: 'Material ID is required' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(materialId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid material ID format' },
        { status: 400 }
      );
    }
    
    // Connect to the database
    await dbConnect();
    
    // Find comments for the material
    const comments = await Comment.find({ materialId })
      .sort({ createdAt: -1 });
    
    // Calculate average rating
    const ratings = comments.filter(comment => comment.rating > 0).map(comment => comment.rating);
    const averageRating = ratings.length > 0 
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length 
      : 0;
    
    // Check if user is authenticated and has rated
    let userRating = 0;
    const isUserAuthenticated = isAuthenticated(request);
    
    if (isUserAuthenticated) {
      const user = getCurrentUser(request);
      const userComment = await Comment.findOne({ materialId, userId: user.id });
      
      if (userComment) {
        userRating = userComment.rating;
      }
    }
    
    return NextResponse.json({
      success: true,
      data: {
        comments,
        averageRating,
        totalRatings: ratings.length,
        userRating,
        isAuthenticated: isUserAuthenticated,
      }
    });
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// POST a new comment or rating
export async function POST(request) {
  try {
    // Check if user is authenticated
    const user = getCurrentUser(request);
    
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    // Connect to the database
    await dbConnect();
    
    // Parse request body
    const body = await request.json();
    const { materialId, comment, rating } = body;
    
    if (!materialId) {
      return NextResponse.json(
        { success: false, error: 'Material ID is required' },
        { status: 400 }
      );
    }
    
    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(materialId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid material ID format' },
        { status: 400 }
      );
    }
    
    // Check if material exists
    const material = await Material.findById(materialId);
    
    if (!material) {
      return NextResponse.json(
        { success: false, error: 'Material not found' },
        { status: 404 }
      );
    }
    
    // Get user details
    const userData = await User.findById(user.id);
    
    if (!userData) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if user has already commented on this material
    const existingComment = await Comment.findOne({ materialId, userId: user.id });
    
    if (existingComment) {
      // Update existing comment
      if (comment !== undefined) {
        existingComment.text = comment;
      }
      
      if (rating !== undefined) {
        existingComment.rating = rating;
      }
      
      existingComment.updatedAt = new Date();
      await existingComment.save();
    } else {
      // Create new comment
      await Comment.create({
        materialId,
        userId: user.id,
        text: comment,
        rating: rating || 0,
        userName: `${userData.firstName} ${userData.lastName}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    
    // Update material rating
    const allComments = await Comment.find({ materialId });
    const ratings = allComments.filter(c => c.rating > 0).map(c => c.rating);
    
    if (ratings.length > 0) {
      const averageRating = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
      material.rating = averageRating;
      await material.save();
    }
    
    // Get updated comments
    const updatedComments = await Comment.find({ materialId })
      .sort({ createdAt: -1 });
    
    // Get user's current rating
    const userComment = await Comment.findOne({ materialId, userId: user.id });
    const userRating = userComment ? userComment.rating : 0;
    
    return NextResponse.json({
      success: true,
      data: {
        comments: updatedComments,
        averageRating: material.rating,
        totalRatings: ratings.length,
        userRating,
        isAuthenticated: true,
      }
    });
  } catch (error) {
    console.error('Error posting comment:', error);
    
    // Handle duplicate key error (user already commented)
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, error: 'You have already commented on this material' },
        { status: 400 }
      );
    }
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation failed', 
          validationErrors 
        },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { success: false, error: 'Failed to post comment' },
      { status: 500 }
    );
  }
}
