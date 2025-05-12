import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';
import { mockMaterials } from '@/lib/fallback-data';

// Mark this route as dynamic
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(request) {
  try {
    // Parse the request body
    const body = await request.json();
    const { limit = 10, category, searchTerm, page = 1 } = body?.body || {};

    // During static generation, skip database operations
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return NextResponse.json({
        success: true,
        data: {
          materials: [],
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 0
        }
      });
    }

    try {
      // Connect to the database
      await dbConnect();

      // Build query
      const query = {};

      if (category) {
        query.categories = { $in: [new RegExp(category, 'i')] };
      }

      if (searchTerm) {
        query.$or = [
          { title: { $regex: searchTerm, $options: 'i' } },
          { author: { $regex: searchTerm, $options: 'i' } },
          { description: { $regex: searchTerm, $options: 'i' } },
        ];
      }

      // Calculate pagination
      const skip = (page - 1) * limit;

      // Execute query
      const materials = await Material.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      // Get total count
      const total = await Material.countDocuments(query);

      // Return the materials with pagination info
      return NextResponse.json({
        success: true,
        data: {
          materials,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (dbError) {
      console.error('Database error in list-materials API:', dbError);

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

      // Return fallback data
      return NextResponse.json({
        success: true,
        data: {
          materials: paginatedMaterials,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    }
  } catch (error) {
    console.error('Error in list-materials API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch materials' },
      { status: 500 }
    );
  }
}
