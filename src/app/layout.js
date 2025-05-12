import { Inter } from 'next/font/google'
import './globals.css'
import { LocalizationProvider } from '../lib/localization/LocalizationContext'
import { defaultMetadata } from '../lib/metadata'
import { DataProvider } from '@/components/data-provider'

const inter = Inter({ subsets: ['latin'] })

export const metadata = defaultMetadata

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LocalizationProvider>
          <DataProvider>
            {children}
          </DataProvider>
        </LocalizationProvider>
      </body>
    </html>
  )
}