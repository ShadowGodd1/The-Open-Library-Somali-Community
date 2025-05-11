/**
 * Default metadata configuration for SEO
 */

// Site URL from environment variables
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://the-open-library-of-somali-community.vercel.app';

// Default metadata for the entire site
export const defaultMetadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: process.env.NEXT_PUBLIC_SITE_NAME || 'The Open Library of Somali Community',
    template: '%s | The Open Library of Somali Community',
  },
  description: 'A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage.',
  keywords: [
    'Somali literature', 
    'Somali culture', 
    'digital library', 
    'Somali books', 
    'Somali manuscripts', 
    'Somali audio', 
    'Somali research',
    'Somali heritage',
    'Somali language',
    'African literature'
  ],
  authors: [
    { name: 'The Open Library of Somali Community Team' }
  ],
  creator: 'The Open Library of Somali Community',
  publisher: 'The Open Library of Somali Community',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: process.env.NEXT_PUBLIC_SITE_NAME || 'The Open Library of Somali Community',
    title: process.env.NEXT_PUBLIC_SITE_NAME || 'The Open Library of Somali Community',
    description: 'A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage.',
    images: [
      {
        url: `${siteUrl}/images/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: 'The Open Library of Somali Community',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: process.env.NEXT_PUBLIC_SITE_NAME || 'The Open Library of Somali Community',
    description: 'A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage.',
    images: [`${siteUrl}/images/twitter-image.jpg`],
    creator: '@SomaliLibrary',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon-16x16.png',
    apple: '/apple-touch-icon.png',
    other: [
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        url: '/favicon-32x32.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        url: '/favicon-16x16.png',
      },
      {
        rel: 'mask-icon',
        url: '/safari-pinned-tab.svg',
        color: '#5bbad5',
      },
    ],
  },
  manifest: `${siteUrl}/site.webmanifest`,
  alternates: {
    canonical: siteUrl,
    languages: {
      'en-US': `${siteUrl}/en`,
      'so-SO': `${siteUrl}/so`,
      'ar-SA': `${siteUrl}/ar`,
    },
  },
  verification: {
    google: 'google-site-verification-code', // Replace with actual verification code when available
  },
  category: 'education',
};

/**
 * Generate metadata for a specific page
 * @param {Object} options - Metadata options
 * @returns {Object} - Metadata object
 */
export function generateMetadata(options = {}) {
  const {
    title,
    description,
    keywords = [],
    image,
    url,
    noIndex = false,
  } = options;

  // Merge with default metadata
  return {
    ...defaultMetadata,
    title: title || defaultMetadata.title,
    description: description || defaultMetadata.description,
    keywords: [...defaultMetadata.keywords, ...keywords],
    openGraph: {
      ...defaultMetadata.openGraph,
      title: title || defaultMetadata.openGraph.title,
      description: description || defaultMetadata.openGraph.description,
      url: url || defaultMetadata.openGraph.url,
      images: image ? [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title || defaultMetadata.openGraph.title,
        }
      ] : defaultMetadata.openGraph.images,
    },
    twitter: {
      ...defaultMetadata.twitter,
      title: title || defaultMetadata.twitter.title,
      description: description || defaultMetadata.twitter.description,
      images: image ? [image] : defaultMetadata.twitter.images,
    },
    robots: noIndex ? {
      index: false,
      follow: false,
      googleBot: {
        index: false,
        follow: false,
      },
    } : defaultMetadata.robots,
    alternates: {
      ...defaultMetadata.alternates,
      canonical: url || defaultMetadata.alternates.canonical,
    },
  };
}
