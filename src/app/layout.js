import { Inter } from 'next/font/google'
import './globals.css'
import { LocalizationProvider } from '../lib/localization/LocalizationContext'
import { defaultMetadata } from '../lib/metadata'

const inter = Inter({ subsets: ['latin'] })

export const metadata = defaultMetadata

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LocalizationProvider>
          {children}
        </LocalizationProvider>
      </body>
    </html>
  )
}