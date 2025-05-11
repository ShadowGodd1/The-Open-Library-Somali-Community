import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';

export async function POST(request) {
  try {
    // Connect to the database
    await dbConnect();

    const body = await request.json();
    const { query, category, language, year, sort = 'relevance', limit = 20, page = 1 } = body;

    // Build query
    const queryObj = {};

    if (query) {
      // Use MongoDB text search if available
      if (query.length > 2) {
        queryObj.$text = { $search: query };
      } else {
        // For short queries, use regex
        queryObj.$or = [
          { title: { $regex: query, $options: 'i' } },
          { author: { $regex: query, $options: 'i' } },
          { description: { $regex: query, $options: 'i' } },
          { tags: { $regex: query, $options: 'i' } }
        ];
      }
    }

    if (category) {
      queryObj.categories = { $in: [new RegExp(category, 'i')] };
    }

    if (language) {
      queryObj.language = language;
    }

    if (year) {
      if (year === 'older') {
        queryObj.year = { $lt: '2018' };
      } else {
        queryObj.year = year;
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Determine sort order
    let sortOptions = {};

    switch (sort) {
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      case 'oldest':
        sortOptions = { createdAt: 1 };
        break;
      case 'title_asc':
        sortOptions = { title: 1 };
        break;
      case 'title_desc':
        sortOptions = { title: -1 };
        break;
      case 'popular':
        sortOptions = { views: -1 };
        break;
      case 'relevance':
      default:
        // If using text search, sort by text score
        if (queryObj.$text) {
          sortOptions = { score: { $meta: 'textScore' } };
        } else {
          sortOptions = { views: -1 }; // Default to popularity
        }
        break;
    }

    // Execute query
    let materialsQuery = Material.find(queryObj);

    // Add text score projection if using text search
    if (queryObj.$text) {
      materialsQuery = materialsQuery.select({ score: { $meta: 'textScore' } });
    }

    const materials = await materialsQuery
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Material.countDocuments(queryObj);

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
  } catch (error) {
    console.error('Error in search materials API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to search materials' },
      { status: 500 }
    );
  }
}
