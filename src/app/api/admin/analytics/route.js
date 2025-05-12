import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';
import User from '@/models/User';
import Comment from '@/models/Comment';
import Contribution from '@/models/Contribution';
import { isAdmin } from '@/lib/auth';

// Mark this route as dynamic
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(request) {
  try {
    // During static generation, skip auth check and database operations
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      return NextResponse.json(
        { success: false, error: 'This endpoint is only available at runtime' },
        { status: 403 }
      );
    }

    // Check if user is admin
    try {
      if (!isAdmin(request)) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized' },
          { status: 401 }
        );
      }
    } catch (authError) {
      console.error('Auth error:', authError);
      return NextResponse.json(
        { success: false, error: 'Authentication error' },
        { status: 401 }
      );
    }

    // Get time range from query params
    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get('timeRange') || 'month';

    // Connect to the database
    await dbConnect();

    // Calculate date ranges
    const now = new Date();
    let startDate, previousStartDate;

    switch (timeRange) {
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        previousStartDate = new Date(startDate);
        previousStartDate.setDate(startDate.getDate() - 7);
        break;
      case 'year':
        startDate = new Date(now);
        startDate.setFullYear(now.getFullYear() - 1);
        previousStartDate = new Date(startDate);
        previousStartDate.setFullYear(startDate.getFullYear() - 1);
        break;
      case 'month':
      default:
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
        previousStartDate = new Date(startDate);
        previousStartDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    // Get page views (simulated for now)
    const pageViews = Math.floor(Math.random() * 10000) + 5000;
    const previousPageViews = Math.floor(Math.random() * 10000) + 5000;
    const pageViewsChange = calculatePercentageChange(previousPageViews, pageViews);

    // Get downloads
    const downloads = await Material.aggregate([
      { $group: { _id: null, total: { $sum: "$downloads" } } }
    ]);
    const totalDownloads = downloads.length > 0 ? downloads[0].total : 0;

    // Simulate previous downloads
    const previousDownloads = Math.floor(totalDownloads * 0.9);
    const downloadsChange = calculatePercentageChange(previousDownloads, totalDownloads);

    // Get new users
    const newUsers = await User.countDocuments({
      createdAt: { $gte: startDate }
    });
    const previousNewUsers = await User.countDocuments({
      createdAt: { $gte: previousStartDate, $lt: startDate }
    });
    const newUsersChange = calculatePercentageChange(previousNewUsers, newUsers);

    // Get new materials
    const newMaterials = await Material.countDocuments({
      createdAt: { $gte: startDate }
    });
    const previousNewMaterials = await Material.countDocuments({
      createdAt: { $gte: previousStartDate, $lt: startDate }
    });
    const newMaterialsChange = calculatePercentageChange(previousNewMaterials, newMaterials);

    // Get popular categories
    const categoriesData = await Material.aggregate([
      { $unwind: "$categories" },
      { $group: { _id: "$categories", views: { $sum: "$views" } } },
      { $sort: { views: -1 } },
      { $limit: 5 }
    ]);

    const totalViews = categoriesData.reduce((sum, cat) => sum + cat.views, 0);
    const popularCategories = categoriesData.map(cat => ({
      name: cat._id,
      views: cat.views,
      percentage: Math.round((cat.views / totalViews) * 100)
    }));

    // Get user activity
    const commentsCount = await Comment.countDocuments();
    const ratingsCount = await Comment.countDocuments({ rating: { $gt: 0 } });
    const contributionsCount = await Contribution.countDocuments();

    const maxActivityValue = Math.max(commentsCount, ratingsCount, contributionsCount, totalDownloads);

    const userActivity = {
      comments: commentsCount,
      ratings: ratingsCount,
      contributions: contributionsCount,
      downloads: totalDownloads,
      maxValue: maxActivityValue
    };

    // Get top materials
    const topMaterials = await Material.find()
      .sort({ views: -1 })
      .limit(5)
      .select('title author views downloads rating');

    return NextResponse.json({
      success: true,
      data: {
        pageViews,
        pageViewsChange,
        downloads: totalDownloads,
        downloadsChange,
        newUsers,
        newUsersChange,
        newMaterials,
        newMaterialsChange,
        popularCategories,
        userActivity,
        topMaterials
      }
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch analytics data' },
      { status: 500 }
    );
  }
}

// Helper function to calculate percentage change
function calculatePercentageChange(oldValue, newValue) {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return Math.round(((newValue - oldValue) / oldValue) * 100);
}
