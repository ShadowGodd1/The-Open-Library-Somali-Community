import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import User from '@/models/User';
import { getCurrentUser } from '@/lib/auth';
import bcrypt from 'bcryptjs';

// GET user profile
export async function GET(request) {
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
    
    // Find user by ID
    const userData = await User.findById(user.id).select('-password');
    
    if (!userData) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: {
        user: userData
      }
    });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user profile' },
      { status: 500 }
    );
  }
}

// UPDATE user profile
export async function PUT(request) {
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
    const { firstName, lastName, email, currentPassword, newPassword } = body;
    
    // Find user by ID
    const userData = await User.findById(user.id);
    
    if (!userData) {
      return NextResponse.json(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }
    
    // Check if email is already in use by another user
    if (email !== userData.email) {
      const existingUser = await User.findOne({ email });
      
      if (existingUser) {
        return NextResponse.json(
          { success: false, error: 'Email already in use' },
          { status: 400 }
        );
      }
    }
    
    // Update basic info
    userData.firstName = firstName;
    userData.lastName = lastName;
    userData.email = email;
    
    // Update password if provided
    if (currentPassword && newPassword) {
      // Verify current password
      const isMatch = await userData.comparePassword(currentPassword);
      
      if (!isMatch) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Current password is incorrect',
            validationErrors: ['Current password is incorrect']
          },
          { status: 400 }
        );
      }
      
      // Hash new password
      const salt = await bcrypt.genSalt(10);
      userData.password = await bcrypt.hash(newPassword, salt);
    }
    
    // Update timestamp
    userData.updatedAt = new Date();
    
    // Save changes
    await userData.save();
    
    // Return updated user data without password
    const updatedUser = await User.findById(user.id).select('-password');
    
    return NextResponse.json({
      success: true,
      data: {
        user: updatedUser
      }
    });
  } catch (error) {
    console.error('Error updating user profile:', error);
    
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
      { success: false, error: 'Failed to update user profile' },
      { status: 500 }
    );
  }
}
