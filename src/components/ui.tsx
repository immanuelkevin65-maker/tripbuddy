import type { ComponentProps, ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/cn'

/* Small set of primitives in the shadcn/ui style (class-based variants, composable, no runtime CSS). */
const btn = {
  base: 'btn inline-flex items-center justify-center gap-2 rounded-full font-medium disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap',
  variant: {
    primary: 'btn-primary bg-ink text-paper hover:bg-accent-deep',
    soft: 'bg-accent-soft text-accent-deep hover:bg-accent/15',
    outline: 'border border-line bg-raised text-ink hover:border-ink/30 shadow-[0_1px_2px_rgb(16_19_20/0.04)]',
    ghost: 'text-ink/70 hover:bg-ink/5 hover:text-ink',
    danger: 'border border-bad/30 bg-raised text-bad hover:bg-bad-soft',
  },
  size: { sm: 'h-9 px-4 text-[13px]', md: 'h-11 px-5 text-sm', lg: 'h-14 px-7 text-[15px]' },
}
export type BtnProps = { variant?: keyof typeof btn.variant; size?: keyof typeof btn.size }
export const buttonClass = ({ variant = 'primary', size = 'md' }: BtnProps = {}, extra?: string) => cn(btn.base, btn.variant[variant], btn.size[size], extra)
export function Button({ variant, size, className, ...p }: ComponentProps<'button'> & BtnProps) {
  return <button className={buttonClass({ variant, size }, className)} {...p} />
}
export function LinkButton({ variant, size, className, ...p }: ComponentProps<typeof Link> & BtnProps) {
  return <Link className={buttonClass({ variant, size }, className)} {...p} />
}

export function Card({ className, ...p }: ComponentProps<'section'>) {
  return <section className={cn('card min-w-0 rounded-[var(--radius-card)] border border-line/60 bg-card p-6 shadow-[var(--shadow-card)] sm:p-7', className)} {...p} />
}
export function CardTitle({ children, hint, action, className }: { children: ReactNode; hint?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-3', className)}>
      <div>
        <h3 className="font-display text-[21px] leading-tight tracking-[-0.02em]">{children}</h3>
        {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  )
}
const tones = {
  good: 'bg-good-soft text-good', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad', info: 'bg-info-soft text-info',
  muted: 'bg-wash text-muted', accent: 'bg-accent-soft text-accent-deep',
}
export type Tone = keyof typeof tones
export function Badge({ tone = 'muted', className, ...p }: ComponentProps<'span'> & { tone?: Tone | string }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium', tones[(tone as Tone)] ?? tones.muted, className)} {...p} />
}
export function Avatar({ name, color, size = 32 }: { name: string; color?: string; size?: number }) {
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return <span aria-hidden className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-on-accent" style={{ width: size, height: size, background: color || '#5b7a6a', fontSize: size * 0.38 }}>{initials}</span>
}
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}
export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'good' | 'bad' | 'warn' }) {
  return (
    <div>
      <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">{label}</div>
      <div className={cn('num mt-2 font-display text-[34px] leading-none tracking-[-0.03em]', tone === 'bad' && 'text-bad', tone === 'good' && 'text-good', tone === 'warn' && 'text-warn')}>{value}</div>
      {sub && <div className="mt-0.5 text-[13px] text-muted">{sub}</div>}
    </div>
  )
}
export function Progress({ value, tone = 'accent', className }: { value: number; tone?: 'accent' | 'good' | 'warn' | 'bad'; className?: string }) {
  const bg = { accent: 'bg-accent', good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad' }[tone]
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-wash', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={cn('h-full rounded-full transition-all', bg)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}
export function Bar({ label, pct, value, strong }: { label: string; pct: number; value?: ReactNode; strong?: boolean }) {
  return (
    <div className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
      <span className={cn('truncate', strong ? 'font-medium' : 'text-ink/80')}>{label}</span>
      <Progress value={pct} />
      <span className="num w-12 text-right text-muted">{value ?? `${pct}%`}</span>
    </div>
  )
}
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-ink/15 bg-raised/60 px-6 py-12 text-center">
      <p className="font-display text-2xl tracking-tight">{title}</p>
      {children && <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>}
    </div>
  )
}
export function PageHeader({ title, lead, action }: { title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        <h1 className="text-[40px] leading-[1] sm:text-[56px]">{title}</h1>
        {lead && <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-muted">{lead}</p>}
      </div>
      {action}
    </div>
  )
}
export function Notice({ tone = 'info', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <div className={cn('rounded-2xl px-4 py-3 text-sm', tones[tone], className)}>{children}</div>
}
/** Label for money that is only a plan, never a confirmed figure. */
export const Est = () => <span className="ml-1 rounded bg-wash px-1 py-px align-middle text-[10px] font-medium uppercase tracking-wide text-muted">est.</span>
