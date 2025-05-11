import { generateMetadata } from '@/lib/metadata';

/**
 * Metadata for the home page
 */
export function generateHomeMetadata() {
  return generateMetadata({
    title: 'Home',
    description: 'Discover, preserve, and share Somali literature and cultural heritage through our digital platform.',
    keywords: ['Somali library', 'digital archive', 'cultural preservation', 'Somali literature'],
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://the-open-library-of-somali-community.vercel.app',
  });
}
