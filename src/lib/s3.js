import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

// Initialize S3 client
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const bucketName = process.env.AWS_BUCKET_NAME || 'somali-library-uploads';

/**
 * Generate a unique filename for S3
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
 * Upload a file to S3
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} filename - Filename
 * @param {string} contentType - Content type
 * @returns {Promise<string>} S3 URL
 */
export async function uploadToS3(fileBuffer, filename, contentType) {
  const params = {
    Bucket: bucketName,
    Key: filename,
    Body: fileBuffer,
    ContentType: contentType,
  };

  try {
    const command = new PutObjectCommand(params);
    await s3Client.send(command);
    return `https://${bucketName}.s3.amazonaws.com/${filename}`;
  } catch (error) {
    console.error('Error uploading to S3:', error);
    throw new Error('Failed to upload file');
  }
}

/**
 * Generate a presigned URL for file upload
 * @param {string} filename - Filename
 * @param {string} contentType - Content type
 * @returns {Promise<string>} Presigned URL
 */
export async function generatePresignedUploadUrl(filename, contentType) {
  const params = {
    Bucket: bucketName,
    Key: filename,
    ContentType: contentType,
  };

  try {
    const command = new PutObjectCommand(params);
    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 }); // 1 hour
    return presignedUrl;
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    throw new Error('Failed to generate upload URL');
  }
}

/**
 * Generate a presigned URL for file download
 * @param {string} filename - Filename
 * @returns {Promise<string>} Presigned URL
 */
export async function generatePresignedDownloadUrl(filename) {
  const params = {
    Bucket: bucketName,
    Key: filename,
  };

  try {
    const command = new GetObjectCommand(params);
    const presignedUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 }); // 1 hour
    return presignedUrl;
  } catch (error) {
    console.error('Error generating presigned URL:', error);
    throw new Error('Failed to generate download URL');
  }
}

/**
 * Delete a file from S3
 * @param {string} filename - Filename
 * @returns {Promise<void>}
 */
export async function deleteFromS3(filename) {
  const params = {
    Bucket: bucketName,
    Key: filename,
  };

  try {
    const command = new DeleteObjectCommand(params);
    await s3Client.send(command);
  } catch (error) {
    console.error('Error deleting from S3:', error);
    throw new Error('Failed to delete file');
  }
}

/**
 * Extract filename from S3 URL
 * @param {string} url - S3 URL
 * @returns {string} Filename
 */
export function getFilenameFromUrl(url) {
  if (!url) return '';
  const urlParts = url.split('/');
  return urlParts[urlParts.length - 1];
}

/**
 * Check if S3 is configured
 * @returns {boolean} True if S3 is configured
 */
export function isS3Configured() {
  return !!(
    process.env.AWS_ACCESS_KEY_ID &&
    process.env.AWS_SECRET_ACCESS_KEY &&
    process.env.AWS_REGION &&
    process.env.AWS_BUCKET_NAME
  );
}
