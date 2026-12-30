import Link from 'next/link'
import { Bell, Check } from 'lucide-react'
import { currentProfile } from '@/lib/auth'
import { asUser } from '@/lib/db'
import { TopBar } from '@/components/brand'
import { Scenery } from '@/components/scenery'
import { TripNav } from '@/components/trip-nav'
import { Badge, LinkButton } from '@/components/ui'
import { Countdown } from '@/components/client'
import { STAGES, stageIndex } from '@/lib/domain/constants'
import { fmtRange } from '@/lib/time'
import { cn } from '@/lib/cn'
import { tripCtx } from './ctx'

export default async function TripLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await tripCtx(id)
  const { trip, me } = ctx
  const profile = await currentProfile()
  const [{ n: unread }] = await asUser(ctx.uid, (q) => q<{ n: number }>(`select count(*)::int as n from notifications where user_id = $1 and trip_id = $2 and read_at is null and channel = 'in_app'`, [ctx.uid, id]))
  const base = `/t/${id}`
  const cur = stageIndex(trip.stage)
  const needsAnswer = !ctx.isOrganiser && !trip.closed_at && (me.needs_reconfirmation || ['invited', 'viewed', 'interested', 'tentative'].includes(me.status))
  return (
    <div data-theme={trip.theme}>
      <TopBar profile={profile}>
        <Link href={`${base}/notifications`} className="relative rounded-full p-2 hover:bg-wash" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 && <span className="num absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bad px-1 text-[10px] font-semibold text-on-accent">{unread}</span>}
        </Link>
      </TopBar>
      {trip.is_sample && (
        <div className="bg-warn-soft px-4 py-1.5 text-center text-[13px] text-warn">
          Sample data — the people, payments, bookings and photos in this trip are fictional. Nothing has been booked or paid.{trip.simulated_now && ' The clock is fixed at Sat 13 Feb 2027, 10:40 am so Live Trip Mode can be explored.'}
        </div>
      )}
      <div className="relative overflow-hidden border-b border-line/70">
        <Scenery theme={trip.theme} className="absolute inset-0 h-full w-full opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-paper via-paper/80 to-paper/10" />
        <div className="relative mx-auto max-w-[1320px] px-4 py-6 sm:px-6 sm:py-8">
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <Badge tone="accent">{STAGES[cur]?.label}</Badge>
            {trip.closed_at && <Badge>Read-only archive</Badge>}
            <span className="text-muted">Trip ID {trip.code}</span>
          </div>
          <h1 className="mt-2 max-w-3xl text-[26px] leading-tight sm:text-[34px]">{trip.name}</h1>
          <p className="mt-1 text-ink/70">
            {trip.destination ?? 'Destination to be decided'} · {fmtRange(trip.start_date, trip.end_date)}
            {trip.start_date && !trip.closed_at && !trip.is_sample && cur < stageIndex('live') && <> · <Countdown date={trip.start_date} label="Under way" /></>}
          </p>
          <ol className="mt-5 flex gap-1 overflow-x-auto pb-1" aria-label="Trip progress">
            {STAGES.map((s, i) => (
              <li key={s.key} className="min-w-[72px] flex-1" aria-current={i === cur ? 'step' : undefined}>
                <div className={cn('h-1.5 rounded-full', i < cur ? 'bg-accent' : i === cur ? 'bg-accent/60' : 'bg-ink/10')} />
                <div className={cn('mt-1.5 flex items-center gap-1 whitespace-nowrap text-[11px]', i === cur ? 'font-semibold text-ink' : i < cur ? 'text-ink/60' : 'text-ink/40')}>
                  {i < cur && <Check className="h-3 w-3" aria-hidden />}{s.label}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {needsAnswer && (
        <div className="border-b border-line bg-accent-soft">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm sm:px-6">
            <span className="text-accent-deep">{me.needs_reconfirmation ? 'The trip details changed after you confirmed. Please review them and confirm again.' : 'You have not confirmed yet. Tell the organiser whether you are in.'}</span>
            <LinkButton href={`${base}/members#respond`} size="sm">{me.needs_reconfirmation ? 'Review & reconfirm' : 'Respond'}</LinkButton>
          </div>
        </div>
      )}
      <div className="mx-auto flex max-w-[1320px] gap-8 px-4 pb-28 pt-6 sm:px-6 lg:pb-16">
        <TripNav base={base} isOrganiser={ctx.isOrganiser} live={trip.stage === 'live'} />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
