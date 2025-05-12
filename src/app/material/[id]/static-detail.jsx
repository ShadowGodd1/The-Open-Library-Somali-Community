"use client";
import React from "react";
import Link from "next/link";
import MainLayout from "../../../components/main-layout";

// Static material data
const staticMaterials = {
  'static-material-1': {
    id: 'static-material-1',
    title: 'Somali Folk Tales',
    author: 'Traditional',
    description: 'A collection of traditional Somali folk tales passed down through generations. These stories reflect the rich oral tradition of Somalia and provide insights into cultural values, moral lessons, and historical perspectives. The tales feature recurring characters like the wise elder, the clever herdsman, and animals that often serve as metaphors for human behavior.',
    year: '2022',
    language: 'Somali',
    thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
    categories: ['books', 'culture'],
    relatedMaterials: [
      {
        _id: 'static-material-2',
        title: 'Modern Somali Poetry',
        author: 'Various Authors',
        thumbnail_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTF8fGJvb2t8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
      },
      {
        _id: 'static-material-3',
        title: 'Traditional Somali Music',
        author: 'Various Artists',
        thumbnail_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8bXVzaWN8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
      }
    ]
  },
  'static-material-2': {
    id: 'static-material-2',
    title: 'Modern Somali Poetry',
    author: 'Various Authors',
    description: 'A compilation of contemporary Somali poetry exploring themes of identity, diaspora, and resilience. This collection brings together works from established and emerging Somali poets, showcasing the evolution of poetic expression in both traditional and modern forms. The poems address contemporary issues while maintaining connections to Somalia\'s rich literary heritage.',
    year: '2021',
    language: 'Somali, English',
    thumbnail_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTF8fGJvb2t8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['books', 'poetry'],
    relatedMaterials: [
      {
        _id: 'static-material-1',
        title: 'Somali Folk Tales',
        author: 'Traditional',
        thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
      },
      {
        _id: 'static-material-6',
        title: 'Contemporary Somali Art',
        author: 'Somali Artists Collective',
        thumbnail_url: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Nnx8YXJ0fGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
      }
    ]
  },
  'static-material-3': {
    id: 'static-material-3',
    title: 'Traditional Somali Music',
    author: 'Various Artists',
    description: 'A collection of traditional Somali music showcasing the rich musical heritage of Somalia. This compilation features recordings of various musical styles from different regions of Somalia, including work songs, celebration music, and spiritual compositions. The collection highlights traditional instruments like the oud, drums, and flutes, along with vocal performances that demonstrate the unique melodic patterns of Somali music.',
    year: '2020',
    language: 'Somali',
    thumbnail_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8bXVzaWN8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['audio', 'culture'],
    relatedMaterials: [
      {
        _id: 'static-material-1',
        title: 'Somali Folk Tales',
        author: 'Traditional',
        thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
      },
      {
        _id: 'static-material-6',
        title: 'Contemporary Somali Art',
        author: 'Somali Artists Collective',
        thumbnail_url: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Nnx8YXJ0fGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
      }
    ]
  },
  'static-material-4': {
    id: 'static-material-4',
    title: 'Somali History: Pre-Colonial Era',
    author: 'Dr. Ahmed Hassan',
    description: 'An academic exploration of Somali history before European colonization. This comprehensive study examines the social structures, trade networks, and political systems that existed in the Somali peninsula before the arrival of colonial powers. Drawing on archaeological evidence, oral histories, and historical documents, the book provides insights into the development of Somali society and its interactions with neighboring regions.',
    year: '2019',
    language: 'English',
    thumbnail_url: 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTB8fGhpc3Rvcnl8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    categories: ['books', 'history', 'research'],
    relatedMaterials: [
      {
        _id: 'static-material-5',
        title: 'Somali Language Guide',
        author: 'Linguistic Society of Somalia',
        thumbnail_url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTJ8fGxhbmd1YWdlfGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
      }
    ]
  },
  'static-material-5': {
    id: 'static-material-5',
    title: 'Somali Language Guide',
    author: 'Linguistic Society of Somalia',
    description: 'A comprehensive guide to the Somali language, including grammar, vocabulary, and pronunciation. This resource is designed for both native speakers seeking to deepen their understanding of the language and non-native speakers learning Somali. The guide includes detailed explanations of Somali grammar rules, common phrases, and pronunciation guides, along with cultural context for language usage.',
    year: '2021',
    language: 'Somali, English',
    thumbnail_url: 'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTJ8fGxhbmd1YWdlfGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
    categories: ['education', 'books'],
    relatedMaterials: [
      {
        _id: 'static-material-1',
        title: 'Somali Folk Tales',
        author: 'Traditional',
        thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
      },
      {
        _id: 'static-material-4',
        title: 'Somali History: Pre-Colonial Era',
        author: 'Dr. Ahmed Hassan',
        thumbnail_url: 'https://images.unsplash.com/photo-1461360228754-6e81c478b882?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTB8fGhpc3Rvcnl8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
      }
    ]
  },
  'static-material-6': {
    id: 'static-material-6',
    title: 'Contemporary Somali Art',
    author: 'Somali Artists Collective',
    description: 'A showcase of contemporary Somali visual arts, featuring works from artists in Somalia and the diaspora. This collection presents paintings, sculptures, photography, and digital art that reflect both traditional Somali aesthetics and modern artistic movements. The featured works explore themes of identity, displacement, resilience, and cultural heritage, offering insights into the diverse experiences of Somali artists around the world.',
    year: '2022',
    language: 'English',
    thumbnail_url: 'https://images.unsplash.com/photo-1536924940846-227afb31e2a5?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Nnx8YXJ0fGVufDB8fDB8fA%3D%3D&auto=format&fit=crop&w=500&q=60',
    categories: ['culture', 'research'],
    relatedMaterials: [
      {
        _id: 'static-material-2',
        title: 'Modern Somali Poetry',
        author: 'Various Authors',
        thumbnail_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTF8fGJvb2t8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
      },
      {
        _id: 'static-material-3',
        title: 'Traditional Somali Music',
        author: 'Various Artists',
        thumbnail_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8bXVzaWN8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
      }
    ]
  }
};

// Fallback material for when ID is not found
const fallbackMaterial = {
  id: 'fallback-material',
  title: 'Sample Somali Material',
  author: 'Unknown Author',
  description: 'This is a placeholder for a Somali cultural material. The specific item you were looking for could not be found, but we invite you to explore our other materials about Somali culture and heritage.',
  year: '2023',
  language: 'Somali, English',
  thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
  categories: ['books', 'culture'],
  relatedMaterials: [
    {
      _id: 'static-material-1',
      title: 'Somali Folk Tales',
      author: 'Traditional',
      thumbnail_url: 'https://images.unsplash.com/photo-1589998059171-988d887df646?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8b3BlbiUyMGJvb2t8ZW58MHx8MHx8&w=1000&q=80',
    },
    {
      _id: 'static-material-2',
      title: 'Modern Somali Poetry',
      author: 'Various Authors',
      thumbnail_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8MTF8fGJvb2t8ZW58MHx8MHx8&auto=format&fit=crop&w=500&q=60',
    }
  ]
};

export default function StaticMaterialDetail({ materialId }) {
  // Get the material data or use fallback
  const material = staticMaterials[materialId] || fallbackMaterial;

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Left Column - Image */}
          <div className="md:w-1/3">
            <div className="sticky top-8">
              <img
                src={material.thumbnail_url}
                alt={material.title}
                className="w-full rounded-lg shadow-lg"
              />
              <div className="mt-6 bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-lg font-semibold mb-4">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {material.categories.map((category, index) => (
                    <Link
                      key={index}
                      href={`/category/${category.toLowerCase()}`}
                      className="px-3 py-1 bg-gray-200 rounded-full text-sm hover:bg-gray-300"
                    >
                      {category}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Content */}
          <div className="md:w-2/3">
            <nav className="text-sm mb-4">
              <Link href="/" className="text-gray-500 hover:text-blue-700">
                Home
              </Link>{" "}
              /{" "}
              <Link href="/browse" className="text-gray-500 hover:text-blue-700">
                Browse
              </Link>{" "}
              /{" "}
              <span className="text-gray-700">{material.title}</span>
            </nav>

            <h1 className="text-3xl md:text-4xl font-bold mb-2">{material.title}</h1>
            <p className="text-xl text-gray-600 mb-6">
              By {material.author}
            </p>

            <div className="prose max-w-none mb-8">
              <h2 className="text-2xl font-semibold mb-4">Description</h2>
              <p className="text-gray-700">{material.description}</p>

              <div className="mt-8">
                <h2 className="text-2xl font-semibold mb-4">Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold">Format</h3>
                    <p>Digital</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Language</h3>
                    <p>{material.language}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Publication Date</h3>
                    <p>{material.year}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Pages</h3>
                    <p>Varies</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <div className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800 text-center cursor-pointer">
                Read Online (Coming Soon)
              </div>
              <div className="border-2 border-blue-700 text-blue-700 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 text-center cursor-pointer">
                Download (Coming Soon)
              </div>
            </div>

            {/* Related Materials */}
            <div className="mt-12 border-t pt-8">
              <h2 className="text-2xl font-semibold mb-6">Related Materials</h2>
              {material.relatedMaterials && material.relatedMaterials.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {material.relatedMaterials.map((relatedMaterial) => (
                    <Link
                      key={relatedMaterial._id}
                      href={`/material/${relatedMaterial._id}`}
                      className="border rounded-lg overflow-hidden shadow-md hover:shadow-lg transition-shadow"
                    >
                      <img
                        src={relatedMaterial.thumbnail_url}
                        alt={relatedMaterial.title}
                        className="w-full h-40 object-cover"
                      />
                      <div className="p-4">
                        <h3 className="font-semibold">{relatedMaterial.title}</h3>
                        <p className="text-sm text-gray-600">{relatedMaterial.author}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="bg-gray-50 p-6 rounded-lg text-center">
                  <p className="text-gray-700">No related materials found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
