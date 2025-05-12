"use client";
import React from "react";
import Link from "next/link";

// Static featured materials data
const staticMaterials = [
  {
    id: 'static-material-1',
    title: 'Somali Folk Tales',
    author: 'Traditional',
    description: 'A collection of traditional Somali folk tales passed down through generations.',
    thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
    categories: ['books', 'culture'],
  },
  {
    id: 'static-material-2',
    title: 'Modern Somali Poetry',
    author: 'Various Authors',
    description: 'A compilation of contemporary Somali poetry exploring themes of identity, diaspora, and resilience.',
    thumbnail_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTF8fGJvb2t8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['books', 'poetry'],
  },
  {
    id: 'static-material-3',
    title: 'Traditional Somali Music',
    author: 'Various Artists',
    description: 'A collection of traditional Somali music showcasing the rich musical heritage of Somalia.',
    thumbnail_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8bXVzaWN8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['audio', 'culture'],
  },
  {
    id: 'static-material-4',
    title: 'Somali History: Pre-Colonial Era',
    author: 'Dr. Ahmed Hassan',
    description: 'An academic exploration of Somali history before European colonization.',
    thumbnail_url: 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTB8fGhpc3Rvcnl8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['books', 'history', 'research'],
  },
  {
    id: 'static-material-5',
    title: 'Somali Language Guide',
    author: 'Linguistic Society of Somalia',
    description: 'A comprehensive guide to the Somali language, including grammar, vocabulary, and pronunciation.',
    thumbnail_url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTJ8fGxhbmd1YWdlfGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
    categories: ['education', 'books'],
  },
  {
    id: 'static-material-6',
    title: 'Contemporary Somali Art',
    author: 'Somali Artists Collective',
    description: 'A showcase of contemporary Somali visual arts, featuring works from artists in Somalia and the diaspora.',
    thumbnail_url: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Nnx8YXJ0fGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
    categories: ['culture', 'research'],
  }
];

function FeaturedMaterials() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {staticMaterials.map((material) => (
        <div
          key={material.id}
          className="border rounded-lg overflow-hidden shadow-lg"
        >
          {material.thumbnail_url && (
            <img
              src={material.thumbnail_url}
              alt={material.title}
              className="w-full h-48 object-cover"
            />
          )}
          <div className="p-4">
            <h3 className="text-xl font-bold mb-2">{material.title}</h3>
            <p className="text-gray-600">{material.author}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {material.categories.map((category, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-200 rounded-full text-sm"
                >
                  {category}
                </span>
              ))}
            </div>
            <Link
              href={`/material/${material.id}`}
              className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              View Details
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FeaturedMaterialsWrapper() {
  return (
    <div className="p-6">
      <FeaturedMaterials />
    </div>
  );
}