'use client'
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { Check, Copy, Loader2, X } from 'lucide-react'
import { buttonClass, type BtnProps } from './ui'
import { cn } from '@/lib/cn'

/** Submit button that shows a pending state while its form's server action runs. */
export function Submit({ children, variant, size, className, confirm, ...p }: ComponentProps<'button'> & BtnProps & { confirm?: string }) {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending || p.disabled} className={buttonClass({ variant, size }, className)}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault() }} {...p}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function Flash({ flash }: { flash: { type: 'ok' | 'err'; msg: string; at: number } | null }) {
  const [shown, setShown] = useState(flash)
  useEffect(() => {
    setShown(flash)
    if (!flash) return
    document.cookie = 'tb_flash=; Max-Age=0; path=/'
    const t = setTimeout(() => setShown(null), flash.type === 'err' ? 12000 : 7000)
    return () => clearTimeout(t)
  }, [flash?.at]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-3 bottom-20 z-50 mx-auto max-w-xl lg:bottom-6">
      <div className={cn('flex items-start gap-3 rounded-2xl px-4 py-3 text-sm text-on-accent shadow-xl', shown.type === 'err' ? 'bg-bad' : 'bg-ink')}>
        <span className="flex-1">{shown.msg}</span>
        <button onClick={() => setShown(null)} aria-label="Dismiss" className="opacity-70 hover:opacity-100"><X className="h-4 w-4" /></button>
      </div>
    </div>
  )
}

export function CopyButton({ text, label = 'Copy', className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className={buttonClass({ variant: 'outline', size: 'sm' }, className)}
      onClick={async () => { try { await navigator.clipboard.writeText(text) } catch { window.prompt('Copy this', text) } setDone(true); setTimeout(() => setDone(false), 1800) }}>
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}{done ? 'Copied' : label}
    </button>
  )
}

/** Disclosure used for inline "add / edit" forms so pages stay calm until the user asks for a form. */
export function Reveal({ label, children, variant = 'soft', size = 'sm', open: initial = false, className }: { label: ReactNode; children: ReactNode; open?: boolean; className?: string } & BtnProps) {
  const [open, setOpen] = useState(initial)
  return (
    <div className={className}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={buttonClass({ variant: open ? 'ghost' : variant, size })}>{open ? 'Close' : label}</button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function Countdown({ date, label }: { date: string; label: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(t) }, [])
  if (now === null) return <span className="opacity-0">–</span>
  const days = Math.ceil((new Date(date + 'T00:00:00+05:30').getTime() - now) / 86400000)
  return <span>{days > 1 ? `${days} days to go` : days === 1 ? 'Tomorrow' : days === 0 ? 'Today' : label}</span>
}
