import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';

/**
 * Generate a sitemap for the application
 * @returns {Promise<Object[]>} Sitemap entries
 */
export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://the-open-library-of-somali-community.vercel.app';
  
  // Connect to the database
  await dbConnect();
  
  // Get all materials
  const materials = await Material.find({ status: 'approved' })
    .select('_id updatedAt')
    .lean();
  
  // Create material entries
  const materialEntries = materials.map((material) => ({
    url: `${baseUrl}/material/${material._id}`,
    lastModified: material.updatedAt || new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));
  
  // Static pages
  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/browse`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/search`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contribute`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/signup`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
  ];
  
  // Category pages
  const categories = [
    'books', 
    'manuscripts', 
    'audio', 
    'research', 
    'poetry', 
    'history', 
    'education', 
    'culture'
  ];
  
  const categoryEntries = categories.map((category) => ({
    url: `${baseUrl}/category/${category}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }));
  
  // Combine all entries
  return [...staticPages, ...categoryEntries, ...materialEntries];
}
