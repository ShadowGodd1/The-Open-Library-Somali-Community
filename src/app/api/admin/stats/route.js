import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';
import User from '@/models/User';
import Contribution from '@/models/Contribution';
import { isAdmin } from '@/lib/auth';

// Mark this route as dynamic
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request) {
  try {
    // Check if user is admin
    if (!isAdmin(request)) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Connect to the database
    await dbConnect();

    // Get total materials count
    const totalMaterials = await Material.countDocuments();

    // Get total users count
    const totalUsers = await User.countDocuments();

    // Get total downloads
    const materialsWithDownloads = await Material.find({}, 'downloads');
    const totalDownloads = materialsWithDownloads.reduce((sum, material) => sum + (material.downloads || 0), 0);

    // Get total views
    const materialsWithViews = await Material.find({}, 'views');
    const totalViews = materialsWithViews.reduce((sum, material) => sum + (material.views || 0), 0);

    // Get pending contributions
    const pendingContributions = await Contribution.find({ status: 'pending' })
      .sort({ submittedAt: -1 })
      .populate('userId', 'firstName lastName email');

    // Get recent signups (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentSignups = await User.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

    // Get category counts
    const materials = await Material.find({}, 'categories');
    const categoryCounts = {};

    materials.forEach(material => {
      material.categories.forEach(category => {
        if (!categoryCounts[category]) {
          categoryCounts[category] = 0;
        }
        categoryCounts[category]++;
      });
    });

    // Get popular materials
    const popularMaterials = await Material.find({})
      .sort({ views: -1 })
      .limit(3)
      .select('title views');

    return NextResponse.json({
      success: true,
      data: {
        totalMaterials,
        totalUsers,
        totalDownloads,
        totalViews,
        pendingContributions: pendingContributions.length,
        pendingContributionsList: pendingContributions,
        recentSignups,
        categoryCounts,
        popularMaterials
      }
    });
  } catch (error) {
    console.error('Error in admin stats API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch admin statistics' },
      { status: 500 }
    );
  }
}
