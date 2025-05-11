"use client";
import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import MainLayout from "../../components/main-layout";
import Link from "next/link";

export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filters, setFilters] = useState({
    category: searchParams.get("category") || "",
    language: searchParams.get("language") || "",
    year: searchParams.get("year") || "",
  });
  const [sortBy, setSortBy] = useState(searchParams.get("sort") || "relevance");
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  });

  // Perform search when filters or sort changes
  useEffect(() => {
    if (searchQuery || filters.category || filters.language || filters.year) {
      performSearch();
    }
  }, [filters, sortBy, pagination.page]);

  // Initial search if query is provided in URL
  useEffect(() => {
    if (initialQuery) {
      performSearch();
    }
  }, [initialQuery]);

  const performSearch = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch("/api/materials/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: searchQuery,
          category: filters.category || undefined,
          language: filters.language || undefined,
          year: filters.year || undefined,
          sort: sortBy,
          page: pagination.page,
          limit: pagination.limit,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setMaterials(data.data.materials);
        setPagination({
          ...pagination,
          total: data.data.total,
          totalPages: data.data.totalPages,
        });
      } else {
        setError(data.error || "Failed to perform search");
      }
    } catch (err) {
      setError("An error occurred while searching");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    pagination.page = 1; // Reset to first page on new search
    performSearch();
  };

  const handleFilterChange = (name, value) => {
    setFilters({
      ...filters,
      [name]: value,
    });
    setPagination({
      ...pagination,
      page: 1, // Reset to first page when filters change
    });
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination({
        ...pagination,
        page: newPage,
      });
    }
  };

  // For demo purposes, using static options
  const categoryOptions = [
    { value: "", label: "All Categories" },
    { value: "books", label: "Books" },
    { value: "manuscripts", label: "Manuscripts" },
    { value: "audio", label: "Audio" },
    { value: "research", label: "Research" },
  ];
  
  const languageOptions = [
    { value: "", label: "All Languages" },
    { value: "somali", label: "Somali" },
    { value: "english", label: "English" },
    { value: "arabic", label: "Arabic" },
  ];
  
  const yearOptions = [
    { value: "", label: "All Years" },
    { value: "2023", label: "2023" },
    { value: "2022", label: "2022" },
    { value: "2021", label: "2021" },
    { value: "2020", label: "2020" },
    { value: "2019", label: "2019" },
    { value: "2018", label: "2018" },
    { value: "older", label: "Before 2018" },
  ];
  
  const sortOptions = [
    { value: "relevance", label: "Relevance" },
    { value: "newest", label: "Newest First" },
    { value: "oldest", label: "Oldest First" },
    { value: "title_asc", label: "Title (A-Z)" },
    { value: "title_desc", label: "Title (Z-A)" },
    { value: "popular", label: "Most Popular" },
  ];

  return (
    <MainLayout>
      <div className="bg-blue-700 text-white py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-6">Advanced Search</h1>
          <form onSubmit={handleSearchSubmit}>
            <div className="relative">
              <input
                type="search"
                placeholder="Search for books, manuscripts, or audio..."
                className="w-full px-4 py-3 rounded-lg border text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="absolute left-3 top-3 text-gray-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                </svg>
              </div>
              <button
                type="submit"
                className="absolute right-3 top-2 bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700"
              >
                Search
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Filters */}
          <div className="md:w-1/4">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold mb-4">Filters</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Category
                  </label>
                  <select
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={filters.category}
                    onChange={(e) => handleFilterChange("category", e.target.value)}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Language
                  </label>
                  <select
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={filters.language}
                    onChange={(e) => handleFilterChange("language", e.target.value)}
                  >
                    {languageOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Year
                  </label>
                  <select
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={filters.year}
                    onChange={(e) => handleFilterChange("year", e.target.value)}
                  >
                    {yearOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-gray-700 font-medium mb-2">
                    Sort By
                  </label>
                  <select
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    {sortOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                
                <div className="pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setFilters({
                        category: "",
                        language: "",
                        year: "",
                      });
                      setSortBy("relevance");
                    }}
                    className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="md:w-3/4">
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
                <p className="text-gray-600 mb-4">
                  Try adjusting your search or filters to find what you're looking for.
                </p>
                <Link
                  href="/browse"
                  className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
                >
                  Browse All Materials
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <h2 className="text-2xl font-bold">
                    {pagination.total} {pagination.total === 1 ? "Result" : "Results"}
                    {searchQuery && <span> for "{searchQuery}"</span>}
                  </h2>
                </div>
                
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
                        <Link
                          href={`/material/${material.id}`}
                          className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                        >
                          View Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
                
                {pagination.totalPages > 1 && (
                  <div className="mt-8 flex justify-center">
                    <nav className="flex items-center space-x-2">
                      <button
                        onClick={() => handlePageChange(pagination.page - 1)}
                        disabled={pagination.page === 1}
                        className="px-3 py-1 rounded border disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Previous
                      </button>
                      
                      {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
                        <button
                          key={page}
                          onClick={() => handlePageChange(page)}
                          className={`px-3 py-1 rounded ${
                            pagination.page === page
                              ? "bg-blue-700 text-white"
                              : "border hover:bg-gray-100"
                          }`}
                        >
                          {page}
                        </button>
                      ))}
                      
                      <button
                        onClick={() => handlePageChange(pagination.page + 1)}
                        disabled={pagination.page === pagination.totalPages}
                        className="px-3 py-1 rounded border disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next
                      </button>
                    </nav>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
