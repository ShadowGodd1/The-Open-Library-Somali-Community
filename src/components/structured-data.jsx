"use client";
import React from 'react';
import Script from 'next/script';

/**
 * Component to add structured data for organization
 */
export function OrganizationStructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "The Open Library of Somali Community",
    "url": process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app",
    "logo": `${process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app"}/logo.png`,
    "sameAs": [
      "https://twitter.com/SomaliLibrary",
      "https://facebook.com/SomaliLibrary",
      "https://instagram.com/SomaliLibrary"
    ],
    "description": "A digital platform for discovering, preserving, and sharing Somali literature and cultural heritage."
  };

  return (
    <Script id="organization-structured-data" type="application/ld+json">
      {JSON.stringify(structuredData)}
    </Script>
  );
}

/**
 * Component to add structured data for a digital document
 */
export function MaterialStructuredData({ material }) {
  if (!material) return null;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "DigitalDocument",
    "name": material.title,
    "author": {
      "@type": "Person",
      "name": material.author
    },
    "description": material.description,
    "datePublished": material.year,
    "inLanguage": material.language,
    "about": material.categories.map(category => ({
      "@type": "Thing",
      "name": category
    })),
    "url": `${process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app"}/material/${material._id}`,
    "provider": {
      "@type": "Organization",
      "name": "The Open Library of Somali Community",
      "url": process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app"
    }
  };

  return (
    <Script id="material-structured-data" type="application/ld+json">
      {JSON.stringify(structuredData)}
    </Script>
  );
}

/**
 * Component to add structured data for a collection
 */
export function CollectionStructuredData({ category, materials }) {
  if (!category || !materials || materials.length === 0) return null;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": `${category.charAt(0).toUpperCase() + category.slice(1)} Collection`,
    "description": `Browse our collection of Somali ${category}`,
    "url": `${process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app"}/category/${category}`,
    "hasPart": materials.map(material => ({
      "@type": "DigitalDocument",
      "name": material.title,
      "author": {
        "@type": "Person",
        "name": material.author
      },
      "url": `${process.env.NEXT_PUBLIC_SITE_URL || "https://the-open-library-of-somali-community.vercel.app"}/material/${material._id}`
    }))
  };

  return (
    <Script id="collection-structured-data" type="application/ld+json">
      {JSON.stringify(structuredData)}
    </Script>
  );
}

/**
 * Component to add breadcrumb structured data
 */
export function BreadcrumbStructuredData({ items }) {
  if (!items || items.length === 0) return null;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };

  return (
    <Script id="breadcrumb-structured-data" type="application/ld+json">
      {JSON.stringify(structuredData)}
    </Script>
  );
}
