import Link from 'next/link'
import { ArrowRight, Bell, Check } from 'lucide-react'
import { currentProfile } from '@/lib/auth'
import { asUser } from '@/lib/db'
import { TopBar } from '@/components/brand'
import { Scenery } from '@/components/scenery'
import { TripNav } from '@/components/trip-nav'
import { LinkButton } from '@/components/ui'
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
        <Link href={`${base}/notifications`} className="relative rounded-full p-2.5 text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 && <span className="num absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-bad px-1 text-[10px] font-semibold text-on-accent ring-2 ring-raised">{unread}</span>}
        </Link>
      </TopBar>

      <div className="mx-auto max-w-[1240px] px-3 pt-4 sm:px-5">
        <section className="photo-reveal relative isolate overflow-hidden rounded-[36px] bg-ink">
          <Scenery theme={trip.theme} priority className="absolute inset-0 -z-10" imgClassName="ken-burns" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/85 via-ink/35 to-ink/5" />
          <div className="flex min-h-[300px] flex-col justify-end gap-6 p-6 text-paper sm:min-h-[360px] sm:p-10">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] rise">
              <span className="rounded-full bg-paper/15 px-3 py-1 backdrop-blur-md">{STAGES[cur]?.label}</span>
              {trip.closed_at && <span className="rounded-full bg-paper/15 px-3 py-1 backdrop-blur-md">Archive</span>}
              {trip.is_sample && <span className="rounded-full bg-warn-soft/90 px-3 py-1 text-warn">Sample data</span>}
              <span className="text-paper/70">No. {trip.code}</span>
            </div>
            <div>
              <h1 className="max-w-4xl text-balance text-[40px] leading-[0.98] text-paper rise d-1 sm:text-[64px]">{trip.name}</h1>
              <p className="mt-3 text-[15px] text-paper/80 rise d-2">
                {trip.destination ?? 'Destination to be decided'} <span className="mx-1.5 opacity-50">/</span> {fmtRange(trip.start_date, trip.end_date)}
                {trip.start_date && !trip.closed_at && !trip.is_sample && cur < stageIndex('live') && <><span className="mx-1.5 opacity-50">/</span><Countdown date={trip.start_date} label="Under way" /></>}
              </p>
            </div>
            <ol className="no-scrollbar flex gap-1.5 overflow-x-auto rise d-3" aria-label="Trip progress">
              {STAGES.map((s, i) => (
                <li key={s.key} className="min-w-[78px] flex-1" aria-current={i === cur ? 'step' : undefined}>
                  <div className="h-[3px] overflow-hidden rounded-full bg-paper/20">
                    <div className={cn('h-full rounded-full bg-paper origin-left', i > cur && 'scale-x-0')} style={{ transform: i === cur ? 'scaleX(.5)' : undefined, transition: 'transform 1.2s var(--ease-out)' }} />
                  </div>
                  <div className={cn('mt-2 flex items-center gap-1 whitespace-nowrap text-[11px]', i === cur ? 'font-semibold text-paper' : i < cur ? 'text-paper/70' : 'text-paper/40')}>
                    {i < cur && <Check className="h-3 w-3" aria-hidden />}{s.label}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {trip.is_sample && (
          <p className="mt-3 px-2 text-center text-[13px] text-muted">
            The people, payments, bookings and photos in this trip are fictional. Nothing has been booked or paid.{trip.simulated_now && ' The clock is fixed at Sat 13 Feb 2027, 10:40 am so Live Trip Mode can be explored.'}
          </p>
        )}
        {needsAnswer && (
          <div className="rise mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-accent/20 bg-accent-soft px-5 py-4 text-sm">
            <span className="text-accent-deep">{me.needs_reconfirmation ? 'The trip details changed after you confirmed. Please review them and confirm again.' : 'You have not confirmed yet. Tell the organiser whether you are in.'}</span>
            <LinkButton href={`${base}/members#respond`} size="sm">{me.needs_reconfirmation ? 'Review & reconfirm' : 'Respond'}<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>
          </div>
        )}
      </div>

      <div className="mx-auto max-w-[1240px] px-3 pb-32 pt-5 sm:px-5 lg:pb-20">
        <TripNav base={base} isOrganiser={ctx.isOrganiser} live={trip.stage === 'live'} />
        <main className="mt-8 min-w-0 px-1 sm:px-2">{children}</main>
      </div>
    </div>
  )
}
