import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Contribution from '@/models/Contribution';
import Material from '@/models/Material';
import { getCurrentUser } from '@/lib/auth';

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
    const { title, author, description, category, language, year, type, file_url } = body;
    
    // Validate required fields
    if (!title) {
      return NextResponse.json(
        { success: false, error: 'Title is required' },
        { status: 400 }
      );
    }
    
    if (!type || !['upload', 'suggestion'].includes(type)) {
      return NextResponse.json(
        { success: false, error: 'Valid contribution type is required' },
        { status: 400 }
      );
    }
    
    if (type === 'upload' && !file_url) {
      return NextResponse.json(
        { success: false, error: 'File URL is required for uploads' },
        { status: 400 }
      );
    }
    
    // Create contribution
    const contribution = new Contribution({
      userId: user.id,
      type,
      title,
      author,
      description,
      category,
      language,
      year,
      file_url,
      status: 'pending',
      submittedAt: new Date(),
    });
    
    await contribution.save();
    
    // If it's an upload and auto-approval is enabled, create a material
    const autoApprove = process.env.AUTO_APPROVE_CONTRIBUTIONS === 'true';
    
    if (type === 'upload' && autoApprove) {
      const material = new Material({
        title,
        author,
        description,
        categories: [category],
        language,
        year,
        file_url,
        thumbnail_url: '', // Would be generated in a real implementation
        submittedBy: user.id,
        status: 'approved',
        createdAt: new Date(),
        updatedAt: new Date(),
        downloads: 0,
        views: 0,
      });
      
      await material.save();
      
      // Update contribution with material ID and approved status
      contribution.materialId = material._id;
      contribution.status = 'approved';
      contribution.reviewedAt = new Date();
      await contribution.save();
    }
    
    return NextResponse.json({
      success: true,
      data: {
        contribution: {
          id: contribution._id,
          title: contribution.title,
          status: contribution.status,
        }
      }
    });
  } catch (error) {
    console.error('Error submitting contribution:', error);
    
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
      { success: false, error: 'Failed to submit contribution' },
      { status: 500 }
    );
  }
}
