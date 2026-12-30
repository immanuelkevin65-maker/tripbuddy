import type { Metadata, Viewport } from 'next'
import { cookies } from 'next/headers'
import { Fraunces, Geist } from 'next/font/google'
import './globals.css'
import { Flash } from '@/components/client'
import { Motion } from '@/components/motion'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' })
const fraunces = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz', 'SOFT'], variable: '--font-fraunces' })

export const metadata: Metadata = {
  title: 'Trip Buddy — Your Trip. Your People. One Smart Buddy.',
  description: 'Plan, fund, run and remember a group trip in one calm, beautifully organised place.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f3f4f2', colorScheme: 'light' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let flash = null
  try { const raw = (await cookies()).get('tb_flash')?.value; flash = raw ? JSON.parse(raw) : null } catch { /* ignore a malformed cookie */ }
  return (
    <html lang="en" className={`${geist.variable} ${fraunces.variable} bg-paper`}>
      <body className="min-h-dvh">
        <Motion />
        {children}
        <Flash flash={flash} />
      </body>
    </html>
  )
}
