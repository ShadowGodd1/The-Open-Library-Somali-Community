import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Contribution from '@/models/Contribution';
import Material from '@/models/Material';
import { getCurrentUser } from '@/lib/auth';
import mongoose from 'mongoose';

export async function POST(request) {
  try {
    // Connect to the database
    await dbConnect();

    // Get user ID from request or from auth token
    const body = await request.json();
    let { userId } = body;

    // If no userId provided, try to get from auth token
    if (!userId) {
      const user = getCurrentUser(request);
      if (user && user.id) {
        userId = user.id;
      } else {
        return NextResponse.json(
          { success: false, error: 'User ID is required' },
          { status: 400 }
        );
      }
    }

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID format' },
        { status: 400 }
      );
    }

    // Find user contributions
    const contributions = await Contribution.find({ userId }).sort({ submittedAt: -1 });

    // Enhance contributions with material details
    const enhancedContributions = await Promise.all(
      contributions.map(async (contribution) => {
        const contributionObj = contribution.toObject();

        if (contributionObj.materialId) {
          const material = await Material.findById(contributionObj.materialId);

          if (material) {
            return {
              ...contributionObj,
              materialDetails: {
                title: material.title,
                author: material.author,
                thumbnail_url: material.thumbnail_url,
                categories: material.categories
              }
            };
          }
        }

        return contributionObj;
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        contributions: enhancedContributions
      }
    });
  } catch (error) {
    console.error('Error in user contributions API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user contributions' },
      { status: 500 }
    );
  }
}
