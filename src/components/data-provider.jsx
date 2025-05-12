"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { mockMaterials, mockCategories, mockUsers, mockComments } from '@/lib/fallback-data';

// Create a context for the data
const DataContext = createContext();

// Custom hook to use the data context
export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

export function DataProvider({ children }) {
  // State for all data types
  const [materials, setMaterials] = useState(mockMaterials);
  const [categories, setCategories] = useState(mockCategories);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [initialized, setInitialized] = useState(false);

  // Function to fetch materials
  const fetchMaterials = async (options = {}) => {
    const { limit = 10, category, searchTerm, page = 1 } = options;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/list-materials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          body: {
            limit,
            category,
            searchTerm,
            page,
          },
        }),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success && data.data && data.data.materials) {
        return {
          materials: data.data.materials,
          total: data.data.total,
          page: data.data.page,
          limit: data.data.limit,
          totalPages: data.data.totalPages,
        };
      } else {
        console.warn('Using fallback materials data');
        // Filter mock materials based on category and search term
        let filteredMaterials = [...mockMaterials];
        
        if (category) {
          filteredMaterials = filteredMaterials.filter(material => 
            material.categories.some(cat => cat.toLowerCase().includes(category.toLowerCase()))
          );
        }
        
        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          filteredMaterials = filteredMaterials.filter(material => 
            material.title.toLowerCase().includes(term) ||
            material.author.toLowerCase().includes(term) ||
            material.description.toLowerCase().includes(term)
          );
        }
        
        // Apply pagination
        const total = filteredMaterials.length;
        const skip = (page - 1) * limit;
        const paginatedMaterials = filteredMaterials.slice(skip, skip + limit);
        
        return {
          materials: paginatedMaterials,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        };
      }
    } catch (err) {
      console.error('Error fetching materials:', err);
      setError(err.message || 'Failed to fetch materials');
      
      // Return fallback data
      // Filter mock materials based on category and search term
      let filteredMaterials = [...mockMaterials];
      
      if (category) {
        filteredMaterials = filteredMaterials.filter(material => 
          material.categories.some(cat => cat.toLowerCase().includes(category.toLowerCase()))
        );
      }
      
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filteredMaterials = filteredMaterials.filter(material => 
          material.title.toLowerCase().includes(term) ||
          material.author.toLowerCase().includes(term) ||
          material.description.toLowerCase().includes(term)
        );
      }
      
      // Apply pagination
      const total = filteredMaterials.length;
      const skip = (page - 1) * limit;
      const paginatedMaterials = filteredMaterials.slice(skip, skip + limit);
      
      return {
        materials: paginatedMaterials,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    } finally {
      setLoading(false);
    }
  };

  // Function to get a single material by ID
  const getMaterialById = (id) => {
    // First try to find in the current materials state
    const material = materials.find(m => m._id === id);
    if (material) return material;
    
    // If not found, look in the mock data
    const mockMaterial = mockMaterials.find(m => m._id === id);
    if (mockMaterial) return mockMaterial;
    
    // If still not found, return null
    return null;
  };

  // Initialize data on component mount
  useEffect(() => {
    if (!initialized) {
      const initializeData = async () => {
        try {
          const result = await fetchMaterials({ limit: 20 });
          setMaterials(result.materials);
          setInitialized(true);
        } catch (err) {
          console.error('Error initializing data:', err);
          // Fallback to mock data is already handled in fetchMaterials
          setInitialized(true);
        }
      };
      
      initializeData();
    }
  }, [initialized]);

  // The value that will be provided to consumers of this context
  const value = {
    materials,
    categories,
    loading,
    error,
    fetchMaterials,
    getMaterialById,
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
}
