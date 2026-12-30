import Link from 'next/link'
import { ArrowRight, Sparkles } from 'lucide-react'
import { Donut } from '@/components/charts'
import { Avatar, Badge, Card, CardTitle, Empty, LinkButton, Progress, Stat } from '@/components/ui'
import { Submit } from '@/components/client'
import { STAGES, stageIndex } from '@/lib/domain/constants'
import { inr } from '@/lib/domain/money'
import { clockStr, fmtDateTime, fmtDay, fmtTime, todayStr } from '@/lib/time'
import { activeMembers, confirmedMembers, tripNow } from '@/server/common'
import { budgetData, expenseBoard, ledgerData } from '@/server/finance'
import { itineraryData, notificationsFor, readinessData, taskData } from '@/server/ops'
import { actionLog } from '@/server/ai'
import { setStageAction } from '@/app/actions'
import { withTrip, type PageProps } from './ctx'

export default async function Overview({ params }: PageProps) {
  const { id } = await params
  const d = await withTrip(id, async (q, ctx) => ({
    ctx, budget: await budgetData(q, ctx), ledger: await ledgerData(q, ctx), board: await expenseBoard(q, ctx), days: await itineraryData(q, id), tasks: await taskData(q, id),
    notes: await notificationsFor(q, ctx.uid, id), ready: await readinessData(q, ctx), actions: await actionLog(q, id),
    prefs: (await q<{ n: number }>(`select count(*)::int as n from trip_preference_budgets($1)`, [id]))[0].n,
    invites: (await q<{ n: number }>(`select count(*)::int as n from trip_invitations where trip_id = $1 and not is_open_link and status in ('sent','viewed')`, [id]))[0]?.n ?? 0,
  }))
  const { ctx, budget, ledger, board, days, tasks, notes, ready, actions } = d
  const { trip, members, isOrganiser, me } = ctx
  const base = `/t/${id}`
  const count = (f: (s: string) => boolean) => members.filter((m) => f(m.status)).length
  const confirmed = confirmedMembers(members).length
  const reconfirm = members.filter((m) => m.needs_reconfirmation).length
  const part = [
    { name: 'Confirmed', value: confirmed, color: 'var(--accent)' }, { name: 'Needs to reconfirm', value: reconfirm, color: '#e6b866' },
    { name: 'Tentative', value: count((s) => s === 'tentative'), color: '#a88a55' }, { name: 'No response', value: count((s) => ['invited', 'viewed', 'interested'].includes(s)) + d.invites, color: '#3a3f49' },
    { name: 'Declined / withdrawn', value: count((s) => ['declined', 'withdrawn'].includes(s)), color: '#c97a6c' },
  ]
  const now = tripNow(trip), today = todayStr(now), clock = clockStr(now)
  const day = days.find((x: any) => x.date === today) ?? days.find((x: any) => x.date && x.date > today) ?? days[0]
  const upcoming = day ? day.activities.filter((a: any) => day.date !== today || (a.end_time ?? '24') > clock).slice(0, 4) : []
  const myTasks = tasks.filter((t: any) => t.status !== 'done' && (isOrganiser || t.assignees.some((a: any) => a.member_id === me.id))).slice(0, 5)
  const cur = stageIndex(trip.stage), nextStage = STAGES[cur + 1]
  const pendingActions = actions.filter((a: any) => a.status === 'pending_approval')
  const eligible = activeMembers(members).length

  // Trip Buddy recommendations: plain rules over the trip's real state, each pointing at where to act.
  const recs: { text: string; href: string; cta: string }[] = []
  const awaiting = ledger.payments.filter((p: any) => p.status === 'submitted').length
  if (isOrganiser && pendingActions.length) recs.push({ text: `${pendingActions.length} assistant suggestion(s) are waiting for your approval.`, href: `${base}/ai`, cta: 'Review' })
  if (isOrganiser && awaiting) recs.push({ text: `${awaiting} payment(s) are recorded but not verified. They do not count as paid yet.`, href: `${base}/budget#payments`, cta: 'Verify' })
  if (isOrganiser && ready.unconfirmed.length && cur < stageIndex('live')) recs.push({ text: `${ready.unconfirmed.length} member(s) have not confirmed${ctx.settings.confirmation_deadline ? ` (deadline ${ctx.settings.confirmation_deadline})` : ''}.`, href: `${base}/ready#reminders`, cta: 'Send reminder' })
  if (d.prefs < eligible && cur <= stageIndex('decide')) recs.push({ text: `${eligible - d.prefs} of ${eligible} members have not shared their preferences.`, href: `${base}/preferences`, cta: 'Open' })
  if (isOrganiser && !trip.destination) recs.push({ text: 'Dates and destination are not final. Check the poll results and recommendation.', href: `${base}/decide`, cta: 'Decide' })
  if (isOrganiser && trip.destination && budget.items.length === 0) recs.push({ text: 'No budget lines yet. Add estimates so the per-person cost is clear before asking for advances.', href: `${base}/budget`, cta: 'Plan budget' })
  if (budget.summary.overBudget) recs.push({ text: `The plan is ${inr(budget.summary.variance)} over the group target. Review the largest lines.`, href: `${base}/budget`, cta: 'Review' })
  if (isOrganiser && trip.destination && !trip.itinerary_published_at) recs.push({ text: days.some((x: any) => x.activities.length) ? 'The itinerary is still a draft that members have not been told about.' : 'Generate a first itinerary draft from the group’s preferences.', href: `${base}/itinerary`, cta: 'Open itinerary' })
  if (isOrganiser && trip.itinerary_dirty) recs.push({ text: 'The itinerary changed after it was published. Publish the update so everyone is told.', href: `${base}/itinerary`, cta: 'Publish update' })
  if (isOrganiser && ready.openBookings.length) recs.push({ text: `${ready.openBookings.length} booking(s) are not confirmed as booked.`, href: `${base}/bookings`, cta: 'Bookings' })
  if (board.totals.budgetLeft < 0) recs.push({ text: `Group spending is ${inr(-board.totals.budgetLeft)} over the trip budget.`, href: `${base}/expenses`, cta: 'Expenses' })
  const myNet = board.balances.find((b) => b.memberId === me.id)?.net ?? 0
  if (cur >= stageIndex('settle') && myNet !== 0) recs.push({ text: myNet < 0 ? `You owe ${inr(-myNet)} in the settlement.` : `You are owed ${inr(myNet)} in the settlement.`, href: `${base}/expenses#settlement`, cta: 'See who pays whom' })

  return (
    <div className="space-y-6">
      {recs.length > 0 && (
        <Card className="border-accent/20 bg-accent-soft/50">
          <CardTitle hint="Based on this trip’s current data. Suggestions only — nothing changes until someone acts."><span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-accent" aria-hidden />Trip Buddy suggests</span></CardTitle>
          <ul className="space-y-2">
            {recs.slice(0, 5).map((r) => (
              <li key={r.text} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-raised px-4 py-3 text-sm"><span>{r.text}</span><LinkButton href={r.href} size="sm" variant="soft">{r.cta}<ArrowRight className="h-3.5 w-3.5" /></LinkButton></li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardTitle hint={`${members.length + d.invites} invited in total`} action={<LinkButton href={`${base}/members`} size="sm" variant="ghost">Members</LinkButton>}>Who is coming</CardTitle>
          <div className="flex flex-wrap items-center gap-6">
            <Donut data={part} centre={String(confirmed)} sub="confirmed" />
            <ul className="min-w-40 flex-1 space-y-2 text-sm">
              {part.map((p) => <li key={p.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.name}<span className="num ml-auto font-medium">{p.value}</span></li>)}
            </ul>
          </div>
          {confirmed < ctx.settings.min_participants && <p className="mt-4 text-sm text-warn">The trip needs at least {ctx.settings.min_participants} confirmed people.</p>}
        </Card>
        <Card>
          <CardTitle hint="Only organiser-verified payments count as collected" action={<LinkButton href={`${base}/budget`} size="sm" variant="ghost">Budget</LinkButton>}>Money</CardTitle>
          <div className="grid grid-cols-2 gap-5">
            <Stat label="Planned per person" value={<>{inr(budget.summary.perPerson)}</>} sub={`Target ${inr(trip.budget_per_person)}`} tone={budget.summary.overBudget ? 'bad' : undefined} />
            <Stat label="Collected" value={inr(ledger.totals.paid)} sub={ledger.totals.due ? `of ${inr(ledger.totals.due)} requested` : 'No advance requested yet'} />
          </div>
          {ledger.totals.due > 0 && <Progress className="mt-3" value={(ledger.totals.paid / ledger.totals.due) * 100} tone="good" />}
          <div className="mt-5 grid grid-cols-2 gap-5 border-t border-line pt-5">
            <Stat label="Outstanding" value={inr(ledger.totals.outstanding)} sub={ledger.totals.awaiting ? `${inr(ledger.totals.awaiting)} awaiting verification` : `${ledger.ledgers.filter((l) => l.outstanding > 0).length} member(s)`} tone={ledger.totals.outstanding ? 'warn' : 'good'} />
            <Stat label="Group spent" value={inr(board.totals.group)} sub={board.totals.budget ? `${inr(board.totals.budgetLeft)} of budget left` : undefined} tone={board.totals.budgetLeft < 0 ? 'bad' : undefined} />
          </div>
        </Card>
        <Card>
          <CardTitle hint={day ? `${day.title ?? `Day ${day.day_number}`} · ${fmtDay(day.date)}${trip.itinerary_published_at ? '' : ' · draft'}` : undefined} action={<LinkButton href={`${base}/itinerary`} size="sm" variant="ghost">Full plan</LinkButton>}>Coming up</CardTitle>
          {upcoming.length === 0 ? <Empty title="No itinerary yet">{isOrganiser ? 'Once the destination is final, Trip Buddy can draft the days.' : 'The organiser has not shared the plan yet.'}</Empty> : (
            <ol className="space-y-3">
              {upcoming.map((a: any) => (
                <li key={a.id} className="flex gap-4"><span className="num w-[68px] shrink-0 pt-0.5 text-sm text-muted">{fmtTime(a.start_time)}</span>
                  <div className="min-w-0"><div className="font-medium">{a.title}</div>{a.location && <div className="truncate text-sm text-muted">{a.location}</div>}</div></li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <CardTitle hint={isOrganiser ? 'All open tasks' : 'Assigned to you'} action={<LinkButton href={`${base}/bookings#tasks`} size="sm" variant="ghost">All tasks</LinkButton>}>Tasks</CardTitle>
          {myTasks.length === 0 ? <Empty title="Nothing open" /> : (
            <ul className="divide-y divide-line/70">
              {myTasks.map((t: any) => (
                <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm"><Badge tone={t.status === 'doing' ? 'info' : 'muted'}>{t.status === 'doing' ? 'In progress' : 'To do'}</Badge><span className="min-w-0 flex-1 truncate">{t.title}</span>
                  <span className="hidden text-muted sm:inline">{t.assignees.map((a: any) => a.full_name.split(' ')[0]).join(', ')}</span>{t.due_date && <span className="num text-muted">{fmtDay(t.due_date)}</span>}</li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle action={<LinkButton href={`${base}/notifications`} size="sm" variant="ghost">All</LinkButton>}>Latest for you</CardTitle>
          {notes.length === 0 ? <Empty title="No notifications yet" /> : (
            <ul className="space-y-3">
              {notes.slice(0, 4).map((n: any) => (
                <li key={n.id} className="flex gap-3 text-sm"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? 'bg-line' : 'bg-accent'}`} />
                  <div><div className="font-medium">{n.title}</div><div className="text-muted">{n.body}</div><div className="mt-0.5 text-xs text-muted">{fmtDateTime(n.created_at)}</div></div></li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle hint={`${trip.transport_mode ?? 'Transport to be decided'} · ${trip.accommodation_pref ?? 'Stay to be decided'}`}>The group</CardTitle>
          <div className="flex flex-wrap gap-2">
            {confirmedMembers(members).map((m) => <span key={m.id} className="flex items-center gap-2 rounded-full bg-wash py-1 pl-1 pr-3 text-sm"><Avatar name={m.full_name} color={m.avatar_color} size={24} />{m.full_name.split(' ')[0]}</span>)}
          </div>
          {trip.depart_note && <p className="mt-4 rounded-2xl bg-wash/70 px-4 py-3 text-sm"><span className="font-medium">Departure: </span>{trip.depart_note}</p>}
          {isOrganiser && nextStage && nextStage.key !== 'closed' && !trip.closed_at && (
            <form action={setStageAction} className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
              <input type="hidden" name="tripId" value={id} /><input type="hidden" name="stage" value={nextStage.key} />
              <span className="text-muted">Stage {cur + 1} of {STAGES.length}: {STAGES[cur].label}</span>
              <Submit size="sm" variant="outline" confirm={nextStage.key === 'live' ? 'Start Live Trip Mode for everyone?' : undefined}>Move to “{nextStage.label}”</Submit>
            </form>
          )}
          {isOrganiser && nextStage?.key === 'closed' && <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Ready to wrap up? Close the trip from the <Link className="underline" href={`${base}/report`}>trip report</Link>.</p>}
        </Card>
      </div>
    </div>
  )
}
