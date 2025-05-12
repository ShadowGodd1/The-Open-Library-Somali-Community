/**
 * Fallback data for when the database connection fails
 * This provides mock data to ensure the UI can still render
 */

// Mock materials for the featured materials section
export const mockMaterials = [
  {
    _id: 'mock-material-1',
    title: 'Somali Folk Tales',
    author: 'Traditional',
    description: 'A collection of traditional Somali folk tales passed down through generations.',
    year: '2022',
    language: 'Somali',
    categories: ['books', 'culture'],
    file_url: '#',
    thumbnail_url: '/images/placeholder-book.jpg',
    views: 1250,
    downloads: 450,
    rating: 4.8,
    status: 'approved',
    createdAt: new Date('2022-01-15'),
    updatedAt: new Date('2022-01-15'),
  },
  {
    _id: 'mock-material-2',
    title: 'Modern Somali Poetry',
    author: 'Various Authors',
    description: 'A compilation of contemporary Somali poetry exploring themes of identity, diaspora, and resilience.',
    year: '2021',
    language: 'Somali, English',
    categories: ['books', 'poetry'],
    file_url: '#',
    thumbnail_url: '/images/placeholder-book.jpg',
    views: 980,
    downloads: 320,
    rating: 4.5,
    status: 'approved',
    createdAt: new Date('2021-11-20'),
    updatedAt: new Date('2021-11-20'),
  },
  {
    _id: 'mock-material-3',
    title: 'Traditional Somali Music',
    author: 'Various Artists',
    description: 'A collection of traditional Somali music showcasing the rich musical heritage of Somalia.',
    year: '2020',
    language: 'Somali',
    categories: ['audio', 'culture'],
    file_url: '#',
    thumbnail_url: '/images/placeholder-audio.jpg',
    views: 1500,
    downloads: 600,
    rating: 4.9,
    status: 'approved',
    createdAt: new Date('2020-08-10'),
    updatedAt: new Date('2020-08-10'),
  },
];

// Mock users for authentication
export const mockUsers = [
  {
    _id: 'mock-user-1',
    firstName: 'Ahmed',
    lastName: 'Mohamed',
    email: 'ahmed@example.com',
    role: 'user',
    createdAt: new Date('2022-01-01'),
  },
  {
    _id: 'mock-user-2',
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    role: 'admin',
    createdAt: new Date('2022-01-01'),
  },
];

// Mock comments for material details
export const mockComments = [
  {
    _id: 'mock-comment-1',
    materialId: 'mock-material-1',
    userId: 'mock-user-1',
    userName: 'Ahmed Mohamed',
    content: 'This is a great resource for learning about Somali culture!',
    rating: 5,
    createdAt: new Date('2022-02-15'),
  },
  {
    _id: 'mock-comment-2',
    materialId: 'mock-material-1',
    userId: 'mock-user-2',
    userName: 'Admin User',
    content: 'Very informative and well-presented.',
    rating: 4,
    createdAt: new Date('2022-02-20'),
  },
];

// Mock categories for browsing
export const mockCategories = [
  { name: 'books', count: 45 },
  { name: 'manuscripts', count: 23 },
  { name: 'audio', count: 18 },
  { name: 'research', count: 12 },
  { name: 'poetry', count: 30 },
  { name: 'history', count: 25 },
  { name: 'education', count: 15 },
  { name: 'culture', count: 20 },
];

// Mock contributions for admin dashboard
export const mockContributions = [
  {
    _id: 'mock-contribution-1',
    title: 'Ancient Somali Manuscripts',
    description: 'A collection of ancient Somali manuscripts from the 18th century.',
    author: 'Historical Society of Somalia',
    year: '2023',
    language: 'Somali',
    categories: ['manuscripts', 'history'],
    userId: 'mock-user-1',
    status: 'pending',
    submittedAt: new Date('2023-01-10'),
  },
  {
    _id: 'mock-contribution-2',
    title: 'Somali Diaspora Stories',
    description: 'Personal narratives from the Somali diaspora around the world.',
    author: 'Various Authors',
    year: '2023',
    language: 'Somali, English',
    categories: ['books', 'culture'],
    userId: 'mock-user-2',
    status: 'pending',
    submittedAt: new Date('2023-01-15'),
  },
];

// Function to get fallback data based on type
export function getFallbackData(type) {
  switch (type) {
    case 'materials':
      return mockMaterials;
    case 'users':
      return mockUsers;
    case 'comments':
      return mockComments;
    case 'categories':
      return mockCategories;
    case 'contributions':
      return mockContributions;
    default:
      return [];
  }
}
