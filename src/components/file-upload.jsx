"use client";
import React, { useState, useRef } from 'react';

export default function FileUpload({ onFileUploaded, acceptedFileTypes = "*", maxSizeMB = 20 }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const maxSizeBytes = maxSizeMB * 1024 * 1024; // Convert MB to bytes

  const handleFileChange = (selectedFile) => {
    setError(null);

    // Validate file type if acceptedFileTypes is specified
    if (acceptedFileTypes !== "*") {
      const fileType = selectedFile.type;
      const acceptedTypes = acceptedFileTypes.split(',').map(type => type.trim());

      if (!acceptedTypes.some(type => fileType.match(type))) {
        setError(`File type not accepted. Please upload ${acceptedFileTypes}`);
        return;
      }
    }

    // Validate file size
    if (selectedFile.size > maxSizeBytes) {
      setError(`File size exceeds the maximum limit of ${maxSizeMB}MB`);
      return;
    }

    setFile(selectedFile);
  };

  const handleInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileChange(e.target.files[0]);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      // Try the direct upload method first
      const formData = new FormData();
      formData.append('file', file);

      // Create a new XMLHttpRequest to track upload progress
      const xhr = new XMLHttpRequest();

      // Track upload progress
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(percentComplete);
        }
      };

      // Set up promise to handle completion
      const uploadPromise = new Promise((resolve, reject) => {
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const response = JSON.parse(xhr.responseText);
              resolve(response);
            } catch (e) {
              reject(new Error('Invalid response format'));
            }
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        };

        xhr.onerror = () => {
          reject(new Error('Upload failed'));
        };
      });

      // Configure and send the request
      xhr.open('POST', '/api/upload/direct');
      xhr.send(formData);

      // Wait for upload to complete
      const response = await uploadPromise;

      if (!response.success) {
        throw new Error(response.error || 'Failed to upload file');
      }

      // Notify parent component of successful upload
      onFileUploaded(response.data);

      // Reset state
      setFile(null);
      setUploadProgress(0);
    } catch (err) {
      console.error('Error uploading file:', err);

      // If direct upload fails, try the presigned URL method as fallback
      try {
        // Step 1: Get a presigned URL for upload
        const presignedUrlResponse = await fetch('/api/upload/presigned-url', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            filename: file.name,
            contentType: file.type,
          }),
        });

        const presignedUrlData = await presignedUrlResponse.json();

        if (!presignedUrlResponse.ok) {
          throw new Error(presignedUrlData.error || 'Failed to get upload URL');
        }

        // Step 2: Upload the file using the presigned URL
        const { presignedUrl, url, filename } = presignedUrlData.data;

        // Create a new XMLHttpRequest to track upload progress
        const xhr = new XMLHttpRequest();

        // Track upload progress
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setUploadProgress(percentComplete);
          }
        };

        // Set up promise to handle completion
        const uploadPromise = new Promise((resolve, reject) => {
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve();
            } else {
              reject(new Error(`Upload failed with status ${xhr.status}`));
            }
          };

          xhr.onerror = () => {
            reject(new Error('Upload failed'));
          };
        });

        // Configure and send the request
        xhr.open('PUT', presignedUrl);
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.send(file);

        // Wait for upload to complete
        await uploadPromise;

        // Step 3: Notify parent component of successful upload
        onFileUploaded({
          url,
          filename,
          originalName: file.name,
          type: file.type,
          size: file.size,
        });

        // Reset state
        setFile(null);
        setUploadProgress(0);
      } catch (fallbackErr) {
        console.error('Fallback upload also failed:', fallbackErr);
        setError(fallbackErr.message || 'Failed to upload file');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setFile(null);
    setError(null);
    setUploadProgress(0);
  };

  const handleButtonClick = () => {
    fileInputRef.current.click();
  };

  return (
    <div className="w-full">
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center ${
          dragActive ? 'border-blue-500 bg-blue-50' : error ? 'border-red-500' : 'border-gray-300'
        }`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleInputChange}
          accept={acceptedFileTypes}
          className="hidden"
        />

        {!file ? (
          <div className="cursor-pointer" onClick={handleButtonClick}>
            <svg
              className="w-12 h-12 mx-auto text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            <p className="text-gray-600 font-medium mb-1">
              Drag and drop a file here, or click to select
            </p>
            <p className="text-gray-500 text-sm">
              {acceptedFileTypes === "*"
                ? `Any file type (max ${maxSizeMB}MB)`
                : `Accepted formats: ${acceptedFileTypes} (max ${maxSizeMB}MB)`}
            </p>
          </div>
        ) : (
          <div>
            <svg
              className="w-12 h-12 mx-auto text-green-500 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-gray-700 font-medium mb-1">{file.name}</p>
            <p className="text-gray-500 text-sm">
              {(file.size / (1024 * 1024)).toFixed(2)} MB
            </p>

            {uploading ? (
              <div className="mt-4">
                <div className="w-full bg-gray-200 rounded-full h-2.5 mb-2">
                  <div
                    className="bg-blue-600 h-2.5 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-gray-600 text-sm">{uploadProgress}% uploaded</p>
              </div>
            ) : (
              <div className="flex justify-center space-x-3 mt-4">
                <button
                  onClick={handleUpload}
                  className="bg-blue-700 text-white px-4 py-2 rounded hover:bg-blue-800"
                >
                  Upload
                </button>
                <button
                  onClick={handleCancel}
                  className="border border-gray-300 px-4 py-2 rounded hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-2 text-red-500 text-sm">
          {error}
        </div>
      )}
    </div>
  );
}
