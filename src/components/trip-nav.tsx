'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  const [pending, setPending] = useState<string | null>(null)
  const rail = useRef<HTMLUListElement>(null)
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  useEffect(() => { setMore(false); setPending(null) }, [path])
  const items = ITEMS.filter((i) => !i.organiser || isOrganiser)
  const isActive = (href: string) => (href === '' ? path === base : path.startsWith(base + href))
  const current = pending ?? items.find((i) => isActive(i.href))?.href ?? ''

  // The pill slides to the tapped tab immediately, before the route finishes loading.
  useLayoutEffect(() => {
    const el = rail.current?.querySelector<HTMLElement>(`[data-href="${CSS.escape(current)}"]`)
    if (!el) return
    setPill({ x: el.offsetLeft, w: el.offsetWidth })
    el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [current])

  return (
    <>
      <nav aria-label="Trip sections" className="sticky top-[4.75rem] z-30 hidden lg:block">
        <div className="glass fade-x rounded-full border border-white/70 p-1.5 shadow-[var(--shadow-float)]">
          <ul ref={rail} className="no-scrollbar relative flex gap-0.5 overflow-x-auto">
            {pill && <li aria-hidden className="pointer-events-none absolute inset-y-0 rounded-full bg-ink transition-[transform,width] duration-500 ease-[var(--ease-out)]" style={{ transform: `translateX(${pill.x}px)`, width: pill.w }} />}
            {items.map((i) => {
              const on = current === i.href
              return (
                <li key={i.href} data-href={i.href} className="relative shrink-0">
                  <Link href={base + i.href} onClick={() => setPending(i.href)} aria-current={isActive(i.href) ? 'page' : undefined}
                    className={cn('flex items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-medium transition-colors duration-300', on ? 'text-paper' : 'text-ink/60 hover:text-ink')}>
                    <i.icon className="h-4 w-4" aria-hidden />{i.label}
                    {i.href === '/live' && live && <span className="relative flex h-2 w-2" aria-label="Trip is live"><span className="absolute inset-0 animate-ping rounded-full bg-good/70" /><span className="relative h-2 w-2 rounded-full bg-good" /></span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>

      <nav aria-label="Trip sections" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),12px)] lg:hidden">
        <ul className="glass mx-auto grid max-w-md grid-cols-5 rounded-[28px] border border-white/70 p-1.5 shadow-[var(--shadow-float)]">
          {items.filter((i) => MOBILE.includes(i.href)).map((i) => {
            const on = isActive(i.href)
            return (
              <li key={i.href}>
                <Link href={base + i.href} aria-current={on ? 'page' : undefined} className={cn('flex flex-col items-center gap-1 rounded-[22px] py-2 text-[10.5px] font-medium transition-all duration-500 ease-[var(--ease-spring)] active:scale-90', on ? 'bg-ink text-paper' : 'text-muted')}>
                  <i.icon className="h-5 w-5" aria-hidden />{i.label.replace(' Trip', '')}
                </Link>
              </li>
            )
          })}
          <li><button onClick={() => setMore(true)} aria-expanded={more} className={cn('flex w-full flex-col items-center gap-1 rounded-[22px] py-2 text-[10.5px] font-medium transition-all active:scale-90', !MOBILE.some((m) => isActive(m)) ? 'bg-ink text-paper' : 'text-muted')}><Menu className="h-5 w-5" aria-hidden />More</button></li>
        </ul>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="All trip sections">
          <button className="fade-in absolute inset-0 bg-ink/30 backdrop-blur-sm" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="absolute inset-x-3 bottom-3 rounded-[32px] bg-raised p-5 pb-6 shadow-2xl [animation:sheet_.55s_var(--ease-out)_both]">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
            <div className="mb-4 flex items-center justify-between"><span className="font-display text-2xl tracking-tight">Everything in this trip</span><button onClick={() => setMore(false)} aria-label="Close" className="rounded-full p-2 hover:bg-wash"><X className="h-5 w-5" /></button></div>
            <ul className="stagger grid grid-cols-3 gap-2">
              {items.map((i) => (
                <li key={i.href}><Link href={base + i.href} className={cn('flex h-24 flex-col items-center justify-center gap-2 rounded-3xl border px-2 text-center text-xs font-medium transition-transform active:scale-95', isActive(i.href) ? 'border-ink bg-ink text-paper' : 'border-line text-ink/80')}><i.icon className="h-5 w-5" aria-hidden />{i.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
