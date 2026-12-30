import Link from 'next/link'
import { Bot, MapPin, Navigation, Phone, Siren } from 'lucide-react'
import { ExpenseForm } from '@/components/expense-form'
import { Avatar, Badge, Card, CardTitle, Empty, Notice, Progress, buttonClass } from '@/components/ui'
import { BUDGET_CATEGORIES, stageIndex } from '@/lib/domain/constants'
import { inr } from '@/lib/domain/money'
import { clockStr, fmtDateTime, fmtDay, fmtTime, todayStr } from '@/lib/time'
import { directionsLink, mapsLink } from '@/lib/integrations/channels'
import { confirmedMembers, tripNow } from '@/server/common'
import { expenseBoard } from '@/server/finance'
import { itineraryData, taskData } from '@/server/ops'
import { addExpenseAction } from '@/app/actions'
import { withTrip, type PageProps } from '../ctx'

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

export default async function Live({ params }: PageProps) {
  const { id } = await params
  const d = await withTrip(id, async (q, ctx) => ({ ctx, days: await itineraryData(q, id), tasks: await taskData(q, id), board: await expenseBoard(q, ctx),
    ann: await q<any>(`select * from announcements where trip_id = $1 order by created_at desc limit 2`, [id]),
    stay: (await q<any>(`select title, supplier_name, supplier_contact from bookings where trip_id = $1 and type = 'accommodation' and status = 'booked' limit 1`, [id]))[0] }))
  const { ctx, days, board } = d
  const { trip, me, isOrganiser, members } = ctx
  const base = `/t/${id}`
  const now = tripNow(trip), today = todayStr(now), clock = clockStr(now)
  const isLive = trip.stage === 'live'
  const day = days.find((x: any) => x.date === today)
  const shown = day ?? (trip.start_date && today > trip.start_date ? days[days.length - 1] : days[0])
  const acts: any[] = shown?.activities.filter((a: any) => a.start_time) ?? []
  const cur = day ? acts.find((a) => a.start_time.slice(0, 5) <= clock && (a.end_time ?? '24:00').slice(0, 5) > clock) : undefined
  const next = day ? acts.find((a) => a.start_time.slice(0, 5) > clock) : acts[0]
  const later = day ? acts.filter((a) => a.start_time.slice(0, 5) > clock && a.id !== next?.id) : acts.slice(1)
  const pct = cur?.end_time ? ((mins(clock) - mins(cur.start_time)) / Math.max(mins(cur.end_time) - mins(cur.start_time), 1)) * 100 : 0
  const people = confirmedMembers(members)
  const myTasks = d.tasks.filter((t: any) => t.status !== 'done' && t.assignees.some((a: any) => a.member_id === me.id))
  const organiser = members.find((m) => m.role === 'organiser')!
  const canSpend = !trip.closed_at && !board.settlement && people.some((p) => p.id === me.id)
  const ask = ['What is our next activity?', 'What are the plans for tonight?', 'What is the remaining group budget?', 'Who has not paid?', 'What happens if it rains?']
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-[28px] leading-tight">Live Trip</h1>
        {isLive ? <Badge tone="good"><span className="h-1.5 w-1.5 rounded-full bg-good" />On</Badge> : <Badge>{stageIndex(trip.stage) > stageIndex('live') ? 'Trip finished' : 'Not started'}</Badge>}
        <span className="ml-auto text-sm text-muted">{fmtDateTime(now)}{trip.simulated_now && ' · sample clock'}</span>
      </div>
      {!isLive && <Notice tone="info">{stageIndex(trip.stage) < stageIndex('live') ? `Live Trip Mode switches on when the organiser starts the trip. Until then this is a preview of ${shown ? `day ${shown.day_number}` : 'the plan'}.` : 'The trip is over; this shows the last day of the plan.'}</Notice>}
      {isLive && !day && <Notice tone="warn">Nothing is scheduled for today ({fmtDay(today)}). Showing {shown ? `day ${shown.day_number}` : 'the plan'} instead.</Notice>}

      {!shown || acts.length === 0 ? <Empty title="No itinerary to show yet"><Link className="underline" href={`${base}/itinerary`}>Open the itinerary</Link></Empty> : (
        <>
          {cur && (
            <Card className="border-accent/40 bg-accent text-on-accent">
              <div className="text-xs font-medium uppercase tracking-wider text-on-accent/70">Happening now · day {shown.day_number}</div>
              <h2 className="mt-1 text-[26px] leading-tight">{cur.title}</h2>
              <p className="mt-1 text-on-accent/80">{fmtTime(cur.start_time)} – {fmtTime(cur.end_time)}{cur.location ? ` · ${cur.location}` : ''}</p>
              <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-on-accent/25"><div className="h-full rounded-full bg-on-accent" style={{ width: `${Math.min(Math.max(pct, 3), 100)}%` }} /></div>
              {cur.notes && <p className="mt-3 text-sm text-on-accent/85">{cur.notes}</p>}
              {cur.location && <a href={mapsLink(cur.location)} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full bg-on-accent/15 px-4 py-2 text-sm font-medium hover:bg-on-accent/25"><MapPin className="h-4 w-4" />Open in Maps</a>}
            </Card>
          )}
          {next && (
            <Card>
              <div className="text-xs font-medium uppercase tracking-wider text-muted">{cur || !day ? 'Next' : 'Up next'}{!day && ` · day ${shown.day_number}, ${fmtDay(shown.date)}`}</div>
              <h2 className="mt-1 text-2xl leading-tight">{next.title}</h2>
              <p className="mt-1 text-muted">{fmtTime(next.start_time)}{next.end_time && ` – ${fmtTime(next.end_time)}`}{next.location ? ` · ${next.location}` : ''}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                {day && <Badge tone="accent">Starts in {Math.floor((mins(next.start_time) - mins(clock)) / 60) > 0 ? `${Math.floor((mins(next.start_time) - mins(clock)) / 60)} h ` : ''}{(mins(next.start_time) - mins(clock)) % 60} min</Badge>}
                {next.travel_minutes > 0 && <Badge>~{next.travel_minutes} min travel (planned, not live traffic)</Badge>}
                {next.responsible_name && <Badge>{next.responsible_name.split(' ')[0]} is leading</Badge>}
              </div>
              {next.notes && <p className="mt-3 text-sm text-ink/75">{next.notes}</p>}
              {next.location && <a href={cur?.location ? directionsLink(cur.location, next.location) : mapsLink(next.location)} target="_blank" rel="noreferrer" className={buttonClass({ variant: 'soft' }, 'mt-4')}><Navigation className="h-4 w-4" />Navigate</a>}
            </Card>
          )}
          {!cur && !next && day && <Notice tone="good">That’s everything for today. See you at breakfast.</Notice>}
          {later.length > 0 && (
            <Card>
              <CardTitle action={<Link className="text-sm text-accent underline" href={`${base}/itinerary`}>Full itinerary</Link>}>Later {day ? 'today' : `on day ${shown.day_number}`}</CardTitle>
              <ol className="space-y-2.5">{later.map((a) => <li key={a.id} className="flex gap-4 text-sm"><span className="num w-[68px] shrink-0 text-muted">{fmtTime(a.start_time)}</span><span><span className="font-medium">{a.title}</span>{a.location && <span className="text-muted"> · {a.location}</span>}</span></li>)}</ol>
            </Card>
          )}
        </>
      )}

      {d.ann.length > 0 && (
        <Card><CardTitle>Announcements</CardTitle>
          <ul className="space-y-3">{d.ann.map((a: any) => <li key={a.id} className="text-sm"><div className="font-medium">{a.title}</div><div className="text-ink/75">{a.body}</div><div className="mt-0.5 text-xs text-muted">{fmtDateTime(a.created_at)}</div></li>)}</ul></Card>
      )}

      <Card id="expense" className="scroll-mt-20">
        <CardTitle hint={`Group spent ${inr(board.totals.group)} · ${inr(board.totals.budgetLeft)} of budget left`} action={<Link className="text-sm text-accent underline" href={`${base}/expenses`}>All expenses</Link>}>Add an expense</CardTitle>
        {canSpend ? <ExpenseForm compact action={addExpenseAction} tripId={id} people={people.map((p) => ({ id: p.id, name: p.full_name }))} meId={me.id} isOrganiser={isOrganiser} categories={BUDGET_CATEGORIES} />
          : <p className="text-sm text-muted">{board.settlement ? 'The final settlement is approved, so the ledger is closed.' : 'Only confirmed travellers can add expenses.'}</p>}
      </Card>

      {myTasks.length > 0 && (
        <Card><CardTitle action={<Link className="text-sm text-accent underline" href={`${base}/bookings#tasks`}>Update</Link>}>Your pending tasks</CardTitle>
          <ul className="space-y-2 text-sm">{myTasks.map((t: any) => <li key={t.id} className="flex items-center gap-2"><Badge tone={t.status === 'doing' ? 'info' : 'muted'}>{t.status === 'doing' ? 'In progress' : 'To do'}</Badge>{t.title}</li>)}</ul></Card>
      )}

      <Card>
        <CardTitle hint="Answers come from this trip’s itinerary, ledger and bookings."><span className="flex items-center gap-2"><Bot className="h-4 w-4 text-accent" />Ask Trip Buddy</span></CardTitle>
        <div className="flex flex-wrap gap-2">{ask.map((q) => <Link key={q} href={`${base}/ai?q=${encodeURIComponent(q)}`} className="chip text-[13px]">{q}</Link>)}</div>
      </Card>

      <Card>
        <CardTitle hint="Phone numbers come from each person’s profile.">Group contacts</CardTitle>
        <div className="mb-4 grid gap-2 sm:grid-cols-2">
          <a href="tel:112" className="flex items-center gap-3 rounded-2xl bg-bad-soft px-4 py-3 text-bad"><Siren className="h-5 w-5" /><span><span className="block font-semibold">Emergency: 112</span><span className="text-xs">India’s single emergency number</span></span></a>
          <div className="rounded-2xl bg-wash px-4 py-3 text-sm"><div className="font-medium">Organiser: {organiser.full_name}</div>{organiser.phone ? <a className="text-accent underline" href={`tel:${organiser.phone.replace(/\s/g, '')}`}>{organiser.phone}</a> : <span className="text-muted">No phone on profile</span>}
            {d.stay && <div className="mt-1 text-muted">Stay: {d.stay.supplier_name}{d.stay.supplier_contact ? ` · ${d.stay.supplier_contact}` : ''}</div>}</div>
        </div>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {people.map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-b border-line/60 py-2 text-sm"><Avatar name={m.full_name} color={m.avatar_color} size={28} /><span className="min-w-0 flex-1 truncate">{m.full_name}</span>
              {m.phone ? <a href={`tel:${m.phone.replace(/\s/g, '')}`} aria-label={`Call ${m.full_name}`} className="rounded-full p-2 text-accent hover:bg-accent-soft"><Phone className="h-4 w-4" /></a> : <span className="text-xs text-muted">no number</span>}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted">Trip Buddy does not track anyone’s location. Live location sharing is not part of this version.</p>
      </Card>
    </div>
  )
}
