import { generateMetadata } from '@/lib/metadata';
import dbConnect from '@/lib/mongoose';
import Material from '@/models/Material';

/**
 * Generate metadata for a material detail page
 * @param {Object} params - Route parameters
 * @returns {Promise<Object>} - Metadata object
 */
export async function generateMaterialMetadata({ params }) {
  const { id } = params;
  
  if (!id) {
    return generateMetadata({
      title: 'Material Not Found',
      description: 'The requested material could not be found.',
      noIndex: true,
    });
  }
  
  try {
    // Connect to the database
    await dbConnect();
    
    // Find material by ID
    const material = await Material.findById(id);
    
    if (!material) {
      return generateMetadata({
        title: 'Material Not Found',
        description: 'The requested material could not be found.',
        noIndex: true,
      });
    }
    
    // Generate metadata based on material
    return generateMetadata({
      title: material.title,
      description: material.description.substring(0, 160), // Limit to 160 characters for SEO
      keywords: [
        material.author,
        ...material.categories,
        material.language,
        ...(material.tags || []),
      ],
      image: material.thumbnail_url,
      url: `/material/${id}`,
    });
  } catch (error) {
    console.error('Error generating material metadata:', error);
    
    return generateMetadata({
      title: 'Error',
      description: 'An error occurred while loading this material.',
      noIndex: true,
    });
  }
}
