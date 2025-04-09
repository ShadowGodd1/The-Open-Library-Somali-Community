import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'The Open Library of Somali Community',
  description: 'Discover, preserve, and share Somali literature and cultural heritage',
  keywords: ['Somali', 'library', 'literature', 'culture', 'heritage', 'books', 'manuscripts', 'audio'],
  authors: [{ name: 'Somali Community' }],
  openGraph: {
    title: 'The Open Library of Somali Community',
    description: 'Discover, preserve, and share Somali literature and cultural heritage',
    url: process.env.NEXT_PUBLIC_SITE_URL || 'https://the-open-library-of-somali-community.vercel.app',
    siteName: process.env.NEXT_PUBLIC_SITE_NAME || 'The Open Library of Somali Community',
    locale: 'en_US',
    type: 'website',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}