import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';
import mongoose from 'mongoose';

export async function POST(request) {
  try {
    // Connect to the database
    await dbConnect();

    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Material ID is required' },
        { status: 400 }
      );
    }

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid material ID format' },
        { status: 400 }
      );
    }

    // Find material by ID
    const material = await Material.findById(id);

    if (!material) {
      return NextResponse.json(
        { success: false, error: 'Material not found' },
        { status: 404 }
      );
    }

    // Increment views count
    material.views += 1;
    await material.save();

    // Get related materials (same category)
    const relatedMaterials = await Material.find({
      _id: { $ne: id },
      categories: { $in: material.categories }
    })
      .sort({ views: -1 })
      .limit(3);

    return NextResponse.json({
      success: true,
      data: {
        material,
        relatedMaterials
      }
    });
  } catch (error) {
    console.error('Error in material detail API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch material details' },
      { status: 500 }
    );
  }
}
