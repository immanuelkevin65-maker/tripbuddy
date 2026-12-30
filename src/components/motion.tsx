'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

/**
 * Global interaction layer, wired once with event delegation:
 *  - ripple on any `.btn` press
 *  - cursor-following spotlight on any `.card`
 *  - a slim progress bar while client navigation is in flight
 */
export function Motion() {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const onDown = (e: PointerEvent) => {
      if (reduce) return
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.btn')
      if (!el || el.matches(':disabled')) return
      const r = el.getBoundingClientRect()
      const size = Math.max(r.width, r.height) * 2.4
      const dot = document.createElement('span')
      dot.className = 'ripple'
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`
      el.appendChild(dot)
      dot.addEventListener('animationend', () => dot.remove(), { once: true })
    }
    let frame = 0
    const onMove = (e: PointerEvent) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card')
        if (!el) return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${e.clientX - r.left}px`)
        el.style.setProperty('--my', `${e.clientY - r.top}px`)
      })
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })
    const watch = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => io.observe(el))
    watch()
    const mo = new MutationObserver(watch)
    mo.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('pointermove', onMove, { passive: true })
    return () => { io.disconnect(); mo.disconnect(); document.removeEventListener('pointerdown', onDown); document.removeEventListener('pointermove', onMove) }
  }, [])
  return <Suspense fallback={null}><RouteProgress /></Suspense>
}

function RouteProgress() {
  const path = usePathname()
  const search = useSearchParams()
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement | null)?.closest('a')
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return
      clearTimeout(timer.current)
      setState('loading')
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  useEffect(() => {
    setState((s) => (s === 'loading' ? 'done' : s))
    timer.current = setTimeout(() => setState('idle'), 500)
    return () => clearTimeout(timer.current)
  }, [path, search])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[2px]">
      <div
        className="h-full origin-left bg-accent"
        style={{
          transform: `scaleX(${state === 'loading' ? 0.82 : state === 'done' ? 1 : 0})`,
          opacity: state === 'idle' ? 0 : 1,
          boxShadow: '0 0 12px var(--accent)',
          transition: state === 'loading' ? 'transform 8s cubic-bezier(.1,.8,.2,1), opacity .2s' : state === 'done' ? 'transform .3s ease-out' : 'opacity .4s, transform 0s .4s',
        }}
      />
    </div>
  )
}
