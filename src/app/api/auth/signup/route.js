import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import User from '@/models/User';
import { generateToken, setTokenCookie } from '@/lib/auth';

export async function POST(request) {
  try {
    // Connect to the database
    await dbConnect();

    const body = await request.json();
    const { email, password, firstName, lastName } = body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: 'Email already in use' },
        { status: 400 }
      );
    }

    // Create new user
    const newUser = new User({
      email,
      password, // Will be hashed by the pre-save hook in the User model
      firstName,
      lastName,
      role: 'user'
    });

    // Save user to database
    await newUser.save();

    // Generate JWT token
    const token = generateToken(newUser);

    // Create response
    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: newUser._id,
          email: newUser.email,
          firstName: newUser.firstName,
          lastName: newUser.lastName,
          role: newUser.role
        }
      }
    });

    // Set token in HTTP-only cookie
    setTokenCookie(response, token);

    return response;
  } catch (error) {
    console.error('Error in signup API:', error);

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
      { success: false, error: 'Failed to create account' },
      { status: 500 }
    );
  }
}
