import { put, del, list, head } from '@vercel/blob';
import crypto from 'crypto';

/**
 * Generate a unique filename for uploads
 * @param {string} originalFilename - Original filename
 * @returns {string} Unique filename
 */
export function generateUniqueFilename(originalFilename) {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString('hex');
  const extension = originalFilename.split('.').pop();
  return `${timestamp}-${randomString}.${extension}`;
}

/**
 * Upload a file to Vercel Blob
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} filename - Filename
 * @param {string} contentType - Content type
 * @returns {Promise<string>} Blob URL
 */
export async function uploadToBlob(fileBuffer, filename, contentType) {
  try {
    const { url } = await put(filename, fileBuffer, {
      contentType,
      access: 'public',
    });
    
    return url;
  } catch (error) {
    console.error('Error uploading to Vercel Blob:', error);
    throw new Error('Failed to upload file');
  }
}

/**
 * Generate a presigned URL for file upload
 * @param {string} filename - Filename
 * @param {string} contentType - Content type
 * @returns {Promise<object>} Upload details including URL
 */
export async function generatePresignedUploadUrl(filename, contentType) {
  try {
    const { url, uploadUrl } = await put(filename, null, {
      contentType,
      access: 'public',
    });
    
    return {
      url,
      uploadUrl,
      filename,
    };
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    throw new Error('Failed to generate upload URL');
  }
}

/**
 * Delete a file from Vercel Blob
 * @param {string} url - Blob URL
 * @returns {Promise<void>}
 */
export async function deleteFromBlob(url) {
  try {
    await del(url);
  } catch (error) {
    console.error('Error deleting from Vercel Blob:', error);
    throw new Error('Failed to delete file');
  }
}

/**
 * Extract filename from Blob URL
 * @param {string} url - Blob URL
 * @returns {string} Filename
 */
export function getFilenameFromUrl(url) {
  if (!url) return '';
  const urlParts = url.split('/');
  return urlParts[urlParts.length - 1];
}

/**
 * List all files in a directory
 * @param {string} prefix - Directory prefix
 * @returns {Promise<Array>} List of files
 */
export async function listFiles(prefix = '') {
  try {
    const { blobs } = await list({ prefix });
    return blobs;
  } catch (error) {
    console.error('Error listing files from Vercel Blob:', error);
    throw new Error('Failed to list files');
  }
}

/**
 * Check if Vercel Blob is configured
 * @returns {boolean} True if Vercel Blob is configured
 */
export function isBlobConfigured() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}
