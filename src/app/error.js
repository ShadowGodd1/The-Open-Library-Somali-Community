'use client';

import React from 'react';
import Link from 'next/link';

export default function Error({ error, reset }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
        <h1 className="text-2xl font-bold text-red-600 mb-4">Something went wrong</h1>
        <p className="text-gray-700 mb-4">
          We apologize for the inconvenience. An error has occurred.
        </p>
        {error && (
          <div className="bg-red-50 p-4 rounded-md mb-4">
            <p className="text-sm text-red-800">{error.message || 'Unknown error'}</p>
          </div>
        )}
        <div className="flex flex-col space-y-2">
          <button
            onClick={reset}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
          >
            Try again
          </button>
          <Link
            href="/"
            className="text-center bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300 transition-colors"
          >
            Return to home page
          </Link>
        </div>
      </div>
    </div>
  );
}
