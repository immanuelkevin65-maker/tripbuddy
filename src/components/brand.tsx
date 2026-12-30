import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { Avatar } from './ui'
import { signOutAction } from '@/app/actions'
import type { Profile } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'

export function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label="Trip Buddy home">
      <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-ink text-paper transition-transform duration-700 ease-[var(--ease-spring)] group-hover:rotate-[-18deg]">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 18 9.5 8l4 6 2.5-3.5L21 18Z" /><circle cx="17" cy="6" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="font-display text-[19px] leading-none tracking-tight">Trip <em>Buddy</em></span>
    </Link>
  )
}

/** Floating glass navigation pill, detached from the page edge. */
export function TopBar({ profile, children }: { profile: Profile | null; children?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <header className="glass mx-auto flex h-14 max-w-[1240px] items-center gap-3 rounded-full border border-white/70 pl-4 pr-2 shadow-[var(--shadow-float)] fade-in">
        <Logo href={profile ? '/trips' : '/'} />
        {isDemoMode() && <span className="hidden rounded-full border border-warn/25 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-warn sm:inline">Demo</span>}
        <div className="flex-1" />
        {profile && <Link href="/trips" className="hidden rounded-full px-3.5 py-2 text-sm text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink md:inline">My trips</Link>}
        {children}
        {profile ? (
          <details className="relative">
            <summary className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 hover:bg-ink/5" aria-label="Account menu">
              <Avatar name={profile.full_name} color={profile.avatar_color} size={36} />
              <span className="hidden text-sm font-medium sm:inline">{profile.full_name.split(' ')[0]}</span>
              <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden />
            </summary>
            <div className="absolute right-0 mt-3 w-64 rounded-3xl border border-line bg-raised p-2 text-sm shadow-[var(--shadow-float)]">
              <div className="flex items-center gap-3 px-3 pb-3 pt-2">
                <Avatar name={profile.full_name} color={profile.avatar_color} size={40} />
                <div className="min-w-0"><div className="truncate font-medium">{profile.full_name}</div><div className="text-xs text-muted">Signed in</div></div>
              </div>
              <div className="hairline mb-1" />
              <Link href="/trips" className="block rounded-2xl px-3 py-2.5 transition-colors hover:bg-wash">My trips</Link>
              <Link href="/settings" className="block rounded-2xl px-3 py-2.5 transition-colors hover:bg-wash">Profile &amp; settings</Link>
              {isDemoMode() && <Link href="/login" className="block rounded-2xl px-3 py-2.5 transition-colors hover:bg-wash">Switch demo person</Link>}
              <form action={signOutAction}><button className="block w-full rounded-2xl px-3 py-2.5 text-left text-bad transition-colors hover:bg-bad-soft">Sign out</button></form>
            </div>
          </details>
        ) : (
          <Link href="/login" className="btn btn-primary rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper">Sign in</Link>
        )}
      </header>
    </div>
  )
}
