"use client";
import React, { useState, useEffect } from "react";
import { useData } from "./data-provider";

function FeaturedMaterials({ materials = [], loading = false, error = null }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {loading && <div>Loading...</div>}
      {error && <div>Error: {error}</div>}
      {!loading &&
        !error &&
        materials.map((material) => (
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
              <a
                href={`/material/${material.id}`}
                className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                View Details
              </a>
            </div>
          </div>
        ))}
    </div>
  );
}

function FeaturedMaterialsStory() {
  const { materials, loading, error, fetchMaterials } = useData();
  const [featuredMaterials, setFeaturedMaterials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  useEffect(() => {
    async function loadFeaturedMaterials() {
      setIsLoading(true);
      try {
        const result = await fetchMaterials({ limit: 6 });
        setFeaturedMaterials(result.materials);
      } catch (err) {
        console.error('Error loading featured materials:', err);
        setFetchError(err.message || 'Failed to load featured materials');
      } finally {
        setIsLoading(false);
      }
    }

    loadFeaturedMaterials();
  }, [fetchMaterials]);

  return (
    <div className="p-6">
      <FeaturedMaterials
        materials={featuredMaterials}
        loading={isLoading}
        error={fetchError}
      />
    </div>
  );
}

export default function FeaturedMaterialsWrapper() {
  return <FeaturedMaterialsStory />;
}