"use client";
import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import MainLayout from "../../../components/main-layout";
import CommentsSection from "../../../components/comments-section";
import { MaterialStructuredData, BreadcrumbStructuredData } from "../../../components/structured-data";
import Link from "next/link";
import { useData } from "@/components/data-provider";

export default function MaterialDetailPage() {
  const params = useParams();
  const materialId = params.id;
  const { getMaterialById } = useData();

  const [material, setMaterial] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchMaterialDetail() {
      try {
        setLoading(true);

        // First try to get the material from the data provider
        const cachedMaterial = getMaterialById(materialId);
        if (cachedMaterial) {
          setMaterial(cachedMaterial);
          setLoading(false);
          return;
        }

        // If not found in cache, try the API
        try {
          const response = await fetch("/api/materials/detail", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              id: materialId,
            }),
          });

          const data = await response.json();

          if (response.ok && data.success && data.data && data.data.material) {
            setMaterial(data.data.material);
          } else {
            throw new Error(data.error || "Failed to fetch material details");
          }
        } catch (apiError) {
          console.error("API error:", apiError);

          // As a last resort, use the mock material with the matching ID
          const mockMaterial = getMaterialById('mock-material-1');
          if (mockMaterial) {
            console.warn('Using mock material data');
            setMaterial({
              ...mockMaterial,
              _id: materialId,
            });
          } else {
            throw new Error("Material not found");
          }
        }
      } catch (err) {
        console.error("Error fetching material details:", err);
        setError(err.message || "Failed to fetch material details");
      } finally {
        setLoading(false);
      }
    }

    if (materialId) {
      fetchMaterialDetail();
    }
  }, [materialId, getMaterialById]);

  if (loading) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-700"></div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (error || !material) {
    return (
      <MainLayout>
        <div className="container mx-auto px-4 py-12">
          <div className="bg-red-100 text-red-700 p-6 rounded-lg">
            <h2 className="text-2xl font-bold mb-4">Error</h2>
            <p>{error || "Material not found"}</p>
            <Link href="/browse" className="mt-4 inline-block text-blue-700 hover:underline">
              Return to Browse
            </Link>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <MaterialStructuredData material={material} />
      <BreadcrumbStructuredData
        items={[
          { name: 'Home', url: '/' },
          { name: 'Browse', url: '/browse' },
          { name: material.title, url: `/material/${materialId}` }
        ]}
      />
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Left Column - Image */}
          <div className="md:w-1/3">
            <div className="sticky top-8">
              <img
                src={material.thumbnail_url || "https://via.placeholder.com/600x800?text=No+Image"}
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

              {/* This would be expanded with more content in a real implementation */}
              <div className="mt-8">
                <h2 className="text-2xl font-semibold mb-4">Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-semibold">Format</h3>
                    <p>Digital</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Language</h3>
                    <p>Somali</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Publication Date</h3>
                    <p>2020</p>
                  </div>
                  <div>
                    <h3 className="font-semibold">Pages</h3>
                    <p>245</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              {material.file_url ? (
                <>
                  <a
                    href={material.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800 text-center"
                  >
                    Read Online
                  </a>
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/upload/download-url', {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                          },
                          body: JSON.stringify({
                            materialId,
                          }),
                        });

                        const data = await response.json();

                        if (response.ok) {
                          // Open the download URL in a new tab
                          window.open(data.data.presignedUrl, '_blank');
                        } else {
                          alert(data.error || 'Failed to generate download link');
                        }
                      } catch (err) {
                        console.error('Error generating download link:', err);
                        alert('Failed to generate download link');
                      }
                    }}
                    className="border-2 border-blue-700 text-blue-700 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 text-center"
                  >
                    Download
                  </button>
                </>
              ) : (
                <div className="bg-yellow-100 text-yellow-800 px-6 py-3 rounded-lg">
                  This material is not available for download yet.
                </div>
              )}
            </div>

            {/* Comments Section */}
            <CommentsSection materialId={materialId} />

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
                        src={relatedMaterial.thumbnail_url || "https://via.placeholder.com/300x200?text=Related+Item"}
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
