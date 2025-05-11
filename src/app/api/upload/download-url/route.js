import { NextResponse } from 'next/server';
import { getFilenameFromUrl, isBlobConfigured } from '@/lib/blob';
import { isAuthenticated } from '@/lib/auth';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';
import mongoose from 'mongoose';

export async function POST(request) {
  try {
    // Check if user is authenticated
    if (!isAuthenticated(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if Vercel Blob is configured
    if (!isBlobConfigured()) {
      return NextResponse.json(
        { success: false, error: 'Vercel Blob is not configured' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { materialId } = body;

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

    // Find material by ID
    const material = await Material.findById(materialId);

    if (!material) {
      return NextResponse.json(
        { success: false, error: 'Material not found' },
        { status: 404 }
      );
    }

    if (!material.file_url) {
      return NextResponse.json(
        { success: false, error: 'Material has no file' },
        { status: 400 }
      );
    }

    // With Vercel Blob, we can use the URL directly
    // No need to generate a presigned URL for download
    const filename = getFilenameFromUrl(material.file_url);

    // Increment download count
    material.downloads += 1;
    await material.save();

    return NextResponse.json({
      success: true,
      data: {
        presignedUrl: material.file_url, // Vercel Blob URLs are already accessible
        filename,
        title: material.title,
      },
    });
  } catch (error) {
    console.error('Error generating download URL:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate download URL' },
      { status: 500 }
    );
  }
}
