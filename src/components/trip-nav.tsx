'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bot, CalendarRange, Camera, ClipboardCheck, FileText, HandCoins, Home, Luggage, Map, Menu, Radio, Receipt, Settings2, SlidersHorizontal, Users, X } from 'lucide-react'
import { cn } from '@/lib/cn'

const ITEMS = [
  { href: '', label: 'Overview', icon: Home }, { href: '/members', label: 'Members', icon: Users }, { href: '/preferences', label: 'Preferences', icon: SlidersHorizontal },
  { href: '/decide', label: 'Dates & Destination', icon: CalendarRange }, { href: '/budget', label: 'Budget', icon: HandCoins }, { href: '/itinerary', label: 'Itinerary', icon: Map },
  { href: '/bookings', label: 'Bookings & Tasks', icon: ClipboardCheck }, { href: '/ready', label: 'Get ready', icon: Luggage }, { href: '/live', label: 'Live Trip', icon: Radio },
  { href: '/expenses', label: 'Expenses', icon: Receipt }, { href: '/memories', label: 'Memories', icon: Camera }, { href: '/ai', label: 'Trip Buddy AI', icon: Bot },
  { href: '/report', label: 'Trip report', icon: FileText }, { href: '/manage', label: 'Trip settings', icon: Settings2, organiser: true },
]
const MOBILE = ['', '/itinerary', '/live', '/expenses']

export function TripNav({ base, isOrganiser, live }: { base: string; isOrganiser: boolean; live: boolean }) {
  const path = usePathname()
  const [more, setMore] = useState(false)
  useEffect(() => setMore(false), [path])
  const items = ITEMS.filter((i) => !i.organiser || isOrganiser)
  const active = (href: string) => (href === '' ? path === base : path.startsWith(base + href))
  return (
    <>
      <nav aria-label="Trip sections" className="sticky top-[4.5rem] hidden w-56 shrink-0 self-start lg:block">
        <ul className="space-y-0.5">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={base + i.href} aria-current={active(i.href) ? 'page' : undefined}
                className={cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition', active(i.href) ? 'bg-accent-soft font-medium text-accent-deep' : 'text-ink/70 hover:bg-wash hover:text-ink')}>
                <i.icon className="h-[18px] w-[18px]" aria-hidden />{i.label}
                {i.href === '/live' && live && <span className="ml-auto h-2 w-2 rounded-full bg-good" aria-label="Trip is live" />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Trip sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {items.filter((i) => MOBILE.includes(i.href)).map((i) => (
            <li key={i.href}>
              <Link href={base + i.href} aria-current={active(i.href) ? 'page' : undefined} className={cn('flex flex-col items-center gap-0.5 py-2 text-[11px]', active(i.href) ? 'font-medium text-accent' : 'text-muted')}>
                <i.icon className="h-5 w-5" aria-hidden />{i.label.replace(' Trip', '')}
              </Link>
            </li>
          ))}
          <li><button onClick={() => setMore(true)} aria-expanded={more} className={cn('flex w-full flex-col items-center gap-0.5 py-2 text-[11px]', !MOBILE.some((m) => active(m)) ? 'font-medium text-accent' : 'text-muted')}><Menu className="h-5 w-5" aria-hidden />More</button></li>
        </ul>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="All trip sections">
          <button className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-raised p-5 pb-8 shadow-2xl">
            <div className="mb-3 flex items-center justify-between"><span className="font-semibold">Everything in this trip</span><button onClick={() => setMore(false)} aria-label="Close"><X className="h-5 w-5" /></button></div>
            <ul className="grid grid-cols-3 gap-2">
              {items.map((i) => (
                <li key={i.href}><Link href={base + i.href} className={cn('flex h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border text-center text-xs', active(i.href) ? 'border-accent bg-accent-soft text-accent-deep' : 'border-line text-ink/80')}><i.icon className="h-5 w-5" aria-hidden />{i.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
