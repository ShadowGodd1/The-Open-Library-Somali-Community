import { NextResponse } from 'next/server';

// Sample data for featured materials
const sampleMaterials = [
  {
    id: '1',
    title: 'Aqoonta Iyo Afka',
    author: 'Mohamed Farah Aidid',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Somali+Book',
    categories: ['Books', 'Education'],
    description: 'A comprehensive guide to Somali language and knowledge systems.'
  },
  {
    id: '2',
    title: 'Sheekooyin Soomaaliyeed',
    author: 'Axmed F. Cali',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Somali+Stories',
    categories: ['Books', 'Literature'],
    description: 'A collection of traditional Somali stories and folklore.'
  },
  {
    id: '3',
    title: 'Taariikhda Soomaaliya',
    author: 'Cabdiraxmaan Cabdullahi',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Somali+History',
    categories: ['Books', 'History'],
    description: 'An in-depth exploration of Somali history and cultural heritage.'
  },
  {
    id: '4',
    title: 'Gabayo Soomaaliyeed',
    author: 'Various Artists',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Somali+Poetry',
    categories: ['Audio', 'Poetry'],
    description: 'A collection of traditional Somali poetry and songs.'
  },
  {
    id: '5',
    title: 'Qoraalka Af Soomaaliga',
    author: 'Dr. Maxamed Daahir',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Somali+Writing',
    categories: ['Books', 'Language'],
    description: 'A guide to Somali writing and orthography.'
  },
  {
    id: '6',
    title: 'Cilmiga Bulshada',
    author: 'Jaamac Cumar Ciise',
    thumbnail_url: 'https://via.placeholder.com/300x200?text=Social+Science',
    categories: ['Research', 'Social Science'],
    description: 'Research on Somali social structures and community dynamics.'
  }
];

export async function POST(request) {
  try {
    // Parse the request body
    const body = await request.json();
    const limit = body?.body?.limit || 10;
    
    // Return the sample materials, limited by the requested amount
    return NextResponse.json({
      success: true,
      data: {
        materials: sampleMaterials.slice(0, limit)
      }
    });
  } catch (error) {
    console.error('Error in list-materials API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch materials' },
      { status: 500 }
    );
  }
}
