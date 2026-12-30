import Link from 'next/link'
import { Avatar, Badge } from './ui'
import { signOutAction } from '@/app/actions'
import type { Profile } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 font-display text-xl tracking-tight">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="10" fill="var(--accent)" /><path d="M6 22 L13 11 L18 18 L21 14 L26 22Z" fill="#fff" opacity=".95" /><circle cx="22.5" cy="9.5" r="2.5" fill="#fff" opacity=".8" /></svg>
      Trip Buddy
    </Link>
  )
}
export function TopBar({ profile, children }: { profile: Profile | null; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1320px] items-center gap-3 px-4 sm:px-6">
        <Logo href={profile ? '/trips' : '/'} />
        {isDemoMode() && <Badge tone="warn" className="hidden sm:inline-flex">Demo mode</Badge>}
        <div className="flex-1" />
        {children}
        {profile ? (
          <details className="relative">
            <summary className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-wash" aria-label="Account menu">
              <Avatar name={profile.full_name} color={profile.avatar_color} size={30} />
              <span className="hidden text-sm font-medium sm:inline">{profile.full_name.split(' ')[0]}</span>
            </summary>
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-raised p-2 text-sm shadow-xl">
              <div className="px-3 py-2 text-muted">{profile.full_name}</div>
              <Link href="/trips" className="block rounded-lg px-3 py-2 hover:bg-wash">My trips</Link>
              <Link href="/settings" className="block rounded-lg px-3 py-2 hover:bg-wash">Profile &amp; settings</Link>
              {isDemoMode() && <Link href="/login" className="block rounded-lg px-3 py-2 hover:bg-wash">Switch demo person</Link>}
              <form action={signOutAction}><button className="block w-full rounded-lg px-3 py-2 text-left hover:bg-wash">Sign out</button></form>
            </div>
          </details>
        ) : (
          <Link href="/login" className="rounded-full bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-deep">Sign in</Link>
        )}
      </div>
    </header>
  )
}
