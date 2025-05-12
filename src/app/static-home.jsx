'use client';

import React from 'react';
import Link from 'next/link';

export default function StaticHome() {
  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-blue-700 text-white p-4">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold">The Open Library of Somali Community</h1>
          <nav className="hidden md:block">
            <ul className="flex space-x-6">
              <li><Link href="/" className="hover:underline">Home</Link></li>
              <li><Link href="/browse" className="hover:underline">Browse</Link></li>
              <li><Link href="/search" className="hover:underline">Search</Link></li>
              <li><Link href="/contribute" className="hover:underline">Contribute</Link></li>
              <li><Link href="/login" className="hover:underline">Login</Link></li>
            </ul>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-blue-700 text-white py-16">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">The Open Library of Somali Community</h1>
          <p className="text-xl md:text-2xl mb-8">Discover, preserve, and share Somali literature and cultural heritage</p>
          <div className="flex gap-4">
            <Link
              href="/browse"
              className="bg-white text-blue-700 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100"
            >
              Browse Library
            </Link>
            <Link
              href="/contribute"
              className="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
            >
              Contribute
            </Link>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="container mx-auto px-4 -mt-8">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <input
            type="search"
            placeholder="Search for books, manuscripts, or audio..."
            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Featured Materials */}
      <div className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8">Featured Materials</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="border rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow">
              <div className="h-48 bg-gray-200"></div>
              <div className="p-4">
                <h3 className="font-semibold text-lg">Sample Material {item}</h3>
                <p className="text-gray-600">Author Name</p>
                <p className="mt-2 text-sm text-gray-500">A sample description of this material that showcases Somali culture and heritage.</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="container mx-auto px-4 py-12">
        <h2 className="text-3xl font-bold mb-8">Browse by Category</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Books', 'Manuscripts', 'Audio', 'Research'].map((category) => (
            <div
              key={category}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
            >
              <h3 className="text-xl font-semibold">{category}</h3>
            </div>
          ))}
        </div>
      </div>

      {/* Call to Action */}
      <div className="bg-gray-100 py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Help Preserve Our Heritage</h2>
          <p className="text-xl mb-8">Join our community and contribute to preserving Somali literature and culture</p>
          <Link
            href="/signup"
            className="bg-blue-700 text-white px-8 py-4 rounded-lg font-semibold hover:bg-blue-800"
          >
            Create an Account
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 mt-auto">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="text-xl font-semibold mb-4">The Open Library of Somali Community</h3>
              <p>Preserving and sharing Somali cultural heritage for future generations.</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-4">Quick Links</h3>
              <ul className="space-y-2">
                <li><Link href="/" className="hover:underline">Home</Link></li>
                <li><Link href="/browse" className="hover:underline">Browse</Link></li>
                <li><Link href="/contribute" className="hover:underline">Contribute</Link></li>
                <li><Link href="/about" className="hover:underline">About Us</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xl font-semibold mb-4">Contact</h3>
              <p>Email: info@somalilibrary.org</p>
              <p>Follow us on social media</p>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center">
            <p>&copy; {new Date().getFullYear()} The Open Library of Somali Community. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
