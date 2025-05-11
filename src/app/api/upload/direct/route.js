import { NextResponse } from 'next/server';
import { uploadToBlob, generateUniqueFilename, isBlobConfigured } from '@/lib/blob';
import { isAuthenticated } from '@/lib/auth';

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

    // This endpoint expects a multipart form data request
    const formData = await request.formData();
    const file = formData.get('file');
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file provided' },
        { status: 400 }
      );
    }

    // Get file details
    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = file.name;
    const contentType = file.type;
    
    // Generate a unique filename
    const uniqueFilename = generateUniqueFilename(filename);
    
    // Upload to Vercel Blob
    const url = await uploadToBlob(buffer, uniqueFilename, contentType);
    
    return NextResponse.json({
      success: true,
      data: {
        url,
        filename: uniqueFilename,
        originalName: filename,
        type: contentType,
        size: buffer.length,
      },
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}
