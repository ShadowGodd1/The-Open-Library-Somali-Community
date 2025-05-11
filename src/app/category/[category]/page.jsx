"use client";
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import MainLayout from "../../../components/main-layout";

export default function CategoryPage() {
  const params = useParams();
  const category = params.category;
  
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  const categoryInfo = {
    books: {
      title: "Books",
      description: "Explore our collection of Somali books, including literature, history, and educational materials.",
      color: "bg-blue-700",
    },
    manuscripts: {
      title: "Manuscripts",
      description: "Discover rare and historical Somali manuscripts preserved in our digital archive.",
      color: "bg-green-700",
    },
    audio: {
      title: "Audio",
      description: "Listen to traditional Somali music, poetry, and oral histories.",
      color: "bg-purple-700",
    },
    research: {
      title: "Academic Research",
      description: "Access scholarly articles and research papers about Somali culture, language, and history.",
      color: "bg-red-700",
    },
  };

  const currentCategory = categoryInfo[category] || {
    title: "Category",
    description: "Explore our collection",
    color: "bg-blue-700",
  };

  useEffect(() => {
    async function fetchCategoryMaterials() {
      try {
        setLoading(true);
        const response = await fetch("/api/list-materials", {
          method: "POST",
          body: JSON.stringify({
            body: {
              limit: 20,
              category: category,
              searchTerm: searchTerm || undefined,
            },
          }),
        });
        const data = await response.json();
        if (response.ok) {
          setMaterials(data.data.materials);
        } else {
          setError(data.error);
        }
      } catch (err) {
        setError("Failed to fetch materials");
      } finally {
        setLoading(false);
      }
    }

    fetchCategoryMaterials();
  }, [category, searchTerm]);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  return (
    <MainLayout>
      <div className={`${currentCategory.color} text-white py-12`}>
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">{currentCategory.title}</h1>
          <p className="text-lg md:text-xl mb-6">{currentCategory.description}</p>
          <div className="relative">
            <input
              type="search"
              placeholder={`Search in ${currentCategory.title}...`}
              className="w-full px-4 py-3 rounded-lg border text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={searchTerm}
              onChange={handleSearchChange}
            />
            <button className="absolute right-3 top-3 text-gray-500">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-700"></div>
          </div>
        ) : error ? (
          <div className="bg-red-100 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        ) : materials.length === 0 ? (
          <div className="bg-gray-100 p-8 rounded-lg text-center">
            <h3 className="text-xl font-semibold mb-2">No materials found</h3>
            <p className="text-gray-600">
              Try adjusting your search to find what you're looking for.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materials.map((material) => (
              <div
                key={material.id}
                className="border rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-shadow"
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
                  <p className="text-gray-600 mb-2">{material.author}</p>
                  <div className="mt-2 flex flex-wrap gap-2 mb-4">
                    {material.categories.map((category, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-gray-200 rounded-full text-sm"
                      >
                        {category}
                      </span>
                    ))}
                  </div>
                  <p className="text-gray-700 mb-4 line-clamp-3">
                    {material.description}
                  </p>
                  <a
                    href={`/material/${material.id}`}
                    className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    View Details
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
