import { NextResponse } from 'next/server';
import { generateUniqueFilename, generatePresignedUploadUrl, isBlobConfigured } from '@/lib/blob';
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

    const body = await request.json();
    const { filename, contentType } = body;

    if (!filename || !contentType) {
      return NextResponse.json(
        { success: false, error: 'Filename and content type are required' },
        { status: 400 }
      );
    }

    // Generate a unique filename
    const uniqueFilename = generateUniqueFilename(filename);

    // Generate a presigned URL for upload
    const { url, uploadUrl } = await generatePresignedUploadUrl(uniqueFilename, contentType);

    return NextResponse.json({
      success: true,
      data: {
        presignedUrl: uploadUrl,
        filename: uniqueFilename,
        url: url,
      },
    });
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate presigned URL' },
      { status: 500 }
    );
  }
}
