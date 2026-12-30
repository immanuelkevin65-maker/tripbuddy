import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google'
import './globals.css'
import { Flash } from '@/components/client'
import { Motion } from '@/components/motion'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })
const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument' })

export const metadata: Metadata = {
  title: 'Trip Buddy — Your Trip. Your People. One Smart Buddy.',
  description: 'Plan, fund, run and remember a group trip in one calm, beautifully organised place.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f6f7f9', colorScheme: 'light' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let flash = null
  try { const raw = (await cookies()).get('tb_flash')?.value; flash = raw ? JSON.parse(raw) : null } catch { /* ignore a malformed cookie */ }
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${instrument.variable} bg-paper`}>
      <body className="min-h-dvh">
        <Motion />
        {children}
        <Flash flash={flash} />
      </body>
    </html>
  )
}
