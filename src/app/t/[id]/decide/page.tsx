import { Award, CalendarCheck, Coins, Heart, Route } from 'lucide-react'
import { Badge, Card, CardTitle, Empty, Field, Notice, PageHeader, Progress } from '@/components/ui'
import { Reveal, Submit } from '@/components/client'
import { VOTE_LABELS } from '@/lib/domain/constants'
import { inr, rupees } from '@/lib/domain/money'
import { addDays, fmtDate, fmtRange } from '@/lib/time'
import { decisionData } from '@/server/planning'
import { addDateAction, addDestinationAction, finaliseAction, rankDestinationsAction, removeDateAction, updateDestinationAction, voteDatesAction } from '@/app/actions'
import { cn } from '@/lib/cn'
import { withTrip, type PageProps } from '../ctx'

const KINDS = { hill: 'Hill station', beach: 'Beach', adventure: 'Adventure', city: 'City', nature: 'Nature', other: 'Other' }

function Heatmap({ options, scores }: { options: any[]; scores: any[] }) {
  if (!options.length) return null
  const dayScore = new Map<string, number>()
  for (const o of options) {
    const s = scores.find((x) => x.id === o.id)?.score ?? 0
    for (let d = o.start_date; d <= o.end_date; d = addDays(d, 1)) dayScore.set(d, Math.max(dayScore.get(d) ?? 0, s))
  }
  const months = [...new Set([...dayScore.keys()].map((d) => d.slice(0, 7)))].sort()
  return (
    <div className="flex flex-wrap gap-6">
      {months.map((m) => {
        const first = new Date(m + '-01T00:00:00Z'), pad = (first.getUTCDay() + 6) % 7
        const len = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
        return (
          <div key={m}>
            <div className="mb-2 text-sm font-medium">{fmtDate(m + '-01', { month: 'long', year: 'numeric' })}</div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i}>{d}</span>)}
              {Array.from({ length: pad }, (_, i) => <span key={'p' + i} />)}
              {Array.from({ length: len }, (_, i) => {
                const date = `${m}-${String(i + 1).padStart(2, '0')}`, s = dayScore.get(date)
                return <span key={date} title={s != null ? `${fmtDate(date)}: ${s}% of the group can make it` : undefined}
                  className={cn('num flex h-8 w-8 items-center justify-center rounded-lg text-xs', s != null ? 'font-semibold text-on-accent' : 'text-ink/50')}
                  style={s != null ? { background: 'var(--accent)', opacity: 0.25 + (s / 100) * 0.75 } : undefined}>{i + 1}</span>
              })}
            </div>
          </div>
        )
      })}
      <p className="max-w-[14rem] self-end text-xs text-muted">Darker = more of the group is available or flexible. Hover a date for the figure.</p>
    </div>
  )
}

export default async function Decide({ params }: PageProps) {
  const { id } = await params
  const { ctx, d } = await withTrip(id, async (q, ctx) => ({ ctx, d: await decisionData(q, ctx) }))
  const { trip, isOrganiser, me } = ctx
  const canVote = !trip.closed_at && !['declined', 'withdrawn'].includes(me.status)
  const myDateVote = (oid: string) => d.dateVotes.find((v: any) => v.date_option_id === oid && v.member_id === me.id)
  const myRank = (oid: string) => d.destVotes.find((v: any) => v.destination_option_id === oid && v.member_id === me.id)
  const r = d.report
  const awards = [[Award, 'Best overall', r.bestOverall], [Coins, 'Most economical', r.mostEconomical], [Heart, 'Best for group interests', r.bestForInterests], [Route, 'Easiest to reach', r.mostConvenient]] as const
  const finalDate = d.dateOptions.find((o: any) => o.is_final), finalDest = d.destOptions.find((o: any) => o.is_final)
  return (
    <div className="space-y-6">
      <PageHeader title="Dates & Destination" lead="Everyone votes; Trip Buddy explains what the votes and estimates point to; the organiser makes the final call." />
      {(finalDate || finalDest) && (
        <Notice tone="good"><span className="flex items-center gap-2 font-medium"><CalendarCheck className="h-4 w-4" />Approved: {trip.destination ?? 'destination open'} · {fmtRange(trip.start_date, trip.end_date)}</span></Notice>
      )}

      <Card>
        <CardTitle hint={`${d.eligible.length} people can vote`}>When can everyone make it?</CardTitle>
        {d.dateOptions.length === 0 ? <Empty title="No dates proposed yet">{isOrganiser ? 'Add two or three date ranges for the group to vote on.' : 'The organiser has not proposed dates yet.'}</Empty> : (
          <>
            <Heatmap options={d.dateOptions} scores={d.dateScores} />
            <form action={voteDatesAction} className="mt-6 space-y-3">
              <input type="hidden" name="tripId" value={id} />
              {d.dateOptions.map((o: any) => {
                const s = d.dateScores.find((x: any) => x.id === o.id)!, mine = myDateVote(o.id), best = d.dateScores[0]?.id === o.id && s.score > 0
                const seg = [['available', 'bg-good'], ['flexible', 'bg-good/50'], ['prefer_other', 'bg-warn/60'], ['unavailable', 'bg-bad/60']] as const
                return (
                  <div key={o.id} className={cn('rounded-2xl border p-4', o.is_final ? 'border-accent bg-accent-soft/40' : 'border-line')}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{fmtRange(o.start_date, o.end_date)}</span>{o.label && <span className="text-sm text-muted">{o.label}</span>}
                      {o.is_final && <Badge tone="accent">Final</Badge>}{best && !o.is_final && <Badge tone="good">Best fit so far</Badge>}
                      <span className="num ml-auto text-sm text-muted">{s.can} of {d.eligible.length} can make it</span>
                    </div>
                    <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-wash" role="img" aria-label={`Available ${s.available}, flexible ${s.flexible}, prefer another date ${s.prefer_other}, not available ${s.unavailable}, no vote ${s.noVote}`}>
                      {seg.map(([k, c]) => (s as any)[k] > 0 && <div key={k} className={c} style={{ width: `${((s as any)[k] / Math.max(d.eligible.length, 1)) * 100}%` }} />)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-muted">{seg.map(([k]) => <span key={k}>{VOTE_LABELS[k]}: {(s as any)[k]}</span>)}<span>No vote: {s.noVote}</span></div>
                    {canVote && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {Object.entries(VOTE_LABELS).map(([k, label]) => <label key={k} className="chip text-[13px]"><input type="radio" name={`vote_${o.id}`} value={k} defaultChecked={mine?.vote === k} />{label}</label>)}
                      </div>
                    )}
                  </div>
                )
              })}
              {canVote && <Submit>Save my availability</Submit>}
            </form>
          </>
        )}
        {isOrganiser && !trip.closed_at && (
          <div className="mt-5 flex flex-wrap gap-6 border-t border-line pt-4">
            <Reveal label="Propose a date range">
              <form action={addDateAction} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="tripId" value={id} />
                <Field label="From"><input className="input" type="date" name="start" required /></Field>
                <Field label="To"><input className="input" type="date" name="end" required /></Field>
                <Field label="Label (optional)"><input className="input" name="label" placeholder="Long weekend" /></Field>
                <Submit>Add</Submit>
              </form>
            </Reveal>
            {d.dateOptions.filter((o: any) => !o.is_final).length > 0 && (
              <Reveal label="Remove an option" variant="ghost">
                <div className="flex flex-wrap gap-2">{d.dateOptions.filter((o: any) => !o.is_final).map((o: any) => (
                  <form key={o.id} action={removeDateAction}><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={o.id} /><Submit size="sm" variant="danger" confirm="Remove this date option and its votes?">{fmtRange(o.start_date, o.end_date)}</Submit></form>))}</div>
              </Reveal>
            )}
          </div>
        )}
      </Card>

      {d.destOptions.length > 0 && (
        <Card className="border-accent/20 bg-accent-soft/40">
          <CardTitle hint={r.method}>Trip Buddy’s destination report</CardTitle>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {awards.map(([Icon, label, s]) => s && (
              <div key={label} className="rounded-2xl bg-raised p-4"><Icon className="h-5 w-5 text-accent" aria-hidden /><div className="mt-2 text-xs uppercase tracking-wide text-muted">{label}</div><div className="font-display text-xl">{s.name}</div></div>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {r.scores.map((s, i) => (
              <details key={s.id} className="rounded-2xl bg-raised p-4" open={i === 0}>
                <summary className="flex items-center gap-3"><span className="num flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-deep">{s.total}</span><span className="font-medium">{s.name}</span><span className="ml-auto text-xs text-muted">Why?</span></summary>
                <div className="mt-4 grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2 text-sm">{([['Member rankings', s.parts.votes], ['Interest match', s.parts.interests], ['Budget fit', s.parts.budget], ['Travel convenience', s.parts.convenience]] as const).map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[9rem_1fr_2rem] items-center gap-2"><span className="text-muted">{k}</span><Progress value={v} /><span className="num text-right">{v}</span></div>))}</div>
                  <div className="text-sm">
                    {s.reasons.length > 0 && <ul className="list-disc space-y-1 pl-5">{s.reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
                    {s.tradeoffs.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-warn">{s.tradeoffs.map((x) => <li key={x}>{x}</li>)}</ul>}
                  </div>
                </div>
              </details>
            ))}
          </div>
          {d.analysis.protectedNeeds > 0 && <p className="mt-4 text-sm text-ink/70">{d.analysis.protectedNeeds} member(s) listed accessibility, dietary or safety requirements. The score does not know about these — check the Preferences page before deciding.</p>}
        </Card>
      )}

      <Card>
        <CardTitle hint="Rank the places you would be happy with. 1 is your first choice.">Where should we go?</CardTitle>
        {d.destOptions.length === 0 ? <Empty title="No destinations yet">Suggest one below.</Empty> : (
          <form action={rankDestinationsAction} className="space-y-3">
            <input type="hidden" name="tripId" value={id} />
            {d.destOptions.map((o: any) => {
              const votes = d.destVotes.filter((v: any) => v.destination_option_id === o.id), mine = myRank(o.id)
              return (
                <div key={o.id} data-theme={['hill', 'beach', 'adventure', 'city'].includes(o.kind) ? o.kind : 'neutral'} className={cn('rounded-2xl border p-4', o.is_final ? 'border-accent bg-accent-soft/40' : 'border-line')}>
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><span className="font-display text-xl">{o.name}</span><Badge tone="accent">{KINDS[o.kind as keyof typeof KINDS]}</Badge>{o.is_final && <Badge tone="good">Final</Badge>}</div>
                      {o.description && <p className="mt-1 text-sm text-ink/75">{o.description}</p>}
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                        {o.travel_hours != null && <span>~{o.travel_hours} h{o.distance_km ? ` · ${o.distance_km} km` : ''}</span>}
                        {o.est_cost_per_person != null && <span>~{inr(o.est_cost_per_person)} per person</span>}
                        {o.season_note && <span>{o.season_note}</span>}
                        <span>{votes.filter((v: any) => v.rank === 1).length} first choices · {votes.length} rankings</span>
                      </div>
                      {(o.travel_hours != null || o.est_cost_per_person != null) && <p className="mt-1 text-xs text-muted">Organiser’s estimates, not live prices or travel times.</p>}
                      {votes.filter((v: any) => v.comment).map((v: any) => <p key={v.id} className="mt-2 text-sm text-ink/70">“{v.comment}” — {v.full_name.split(' ')[0]}</p>)}
                    </div>
                    {canVote && (
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-muted" htmlFor={`rank_${o.id}`}>My rank</label>
                        <select id={`rank_${o.id}`} name={`rank_${o.id}`} defaultValue={mine?.rank ?? 0} className="input h-9 w-20 py-0"><option value={0}>—</option>{d.destOptions.map((_: any, i: number) => <option key={i} value={i + 1}>{i + 1}</option>)}</select>
                      </div>
                    )}
                  </div>
                  {canVote && <input className="input mt-3 h-9 text-sm" name={`comment_${o.id}`} defaultValue={mine?.comment ?? ''} placeholder="Add a comment (optional)" aria-label={`Comment on ${o.name}`} />}
                </div>
              )
            })}
            {canVote && <Submit>Save my ranking</Submit>}
          </form>
        )}
        {canVote && (
          <div className="mt-5 flex flex-wrap gap-6 border-t border-line pt-4">
            <Reveal label={isOrganiser ? 'Add a destination' : 'Suggest another place'}>
              <form action={addDestinationAction} className="grid gap-3 sm:grid-cols-3">
                <input type="hidden" name="tripId" value={id} />
                <Field label="Place"><input className="input" name="name" required /></Field>
                <Field label="Type"><select className="input" name="kind">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                <Field label="Why here?"><input className="input" name="description" /></Field>
                {isOrganiser && <>
                  <Field label="Travel time (hours, estimate)"><input className="input" name="travelHours" inputMode="decimal" /></Field>
                  <Field label="Distance (km, estimate)"><input className="input" name="distanceKm" inputMode="numeric" /></Field>
                  <Field label="Cost per person (₹, estimate)"><input className="input" name="estCost" inputMode="decimal" /></Field>
                  <Field label="Good for" hint="Comma separated, e.g. Bonfire, Trekking" className="sm:col-span-2"><input className="input" name="tags" /></Field>
                  <Field label="Season note"><input className="input" name="seasonNote" /></Field>
                </>}
                <div className="sm:col-span-3"><Submit>Add to the poll</Submit></div>
              </form>
            </Reveal>
            {isOrganiser && d.destOptions.length > 0 && (
              <Reveal label="Edit estimates" variant="ghost">
                <div className="space-y-4">{d.destOptions.map((o: any) => (
                  <form key={o.id} action={updateDestinationAction} className="grid items-end gap-3 rounded-2xl bg-wash/60 p-3 sm:grid-cols-6">
                    <input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={o.id} /><input type="hidden" name="description" value={o.description ?? ''} /><input type="hidden" name="seasonNote" value={o.season_note ?? ''} />
                    <Field label="Place"><input className="input" name="name" defaultValue={o.name} required /></Field>
                    <Field label="Type"><select className="input" name="kind" defaultValue={o.kind}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
                    <Field label="Hours"><input className="input" name="travelHours" defaultValue={o.travel_hours ?? ''} /></Field>
                    <Field label="Km"><input className="input" name="distanceKm" defaultValue={o.distance_km ?? ''} /></Field>
                    <Field label="₹ / person"><input className="input" name="estCost" defaultValue={o.est_cost_per_person != null ? rupees(o.est_cost_per_person) : ''} /></Field>
                    <input type="hidden" name="tags" value={(o.tags ?? []).join(', ')} /><Submit size="sm" variant="outline">Save</Submit>
                  </form>))}</div>
              </Reveal>
            )}
          </div>
        )}
      </Card>

      {isOrganiser && !trip.closed_at && (
        <Card>
          <CardTitle hint="Your decision. Everyone is notified, and anyone who already confirmed is asked to confirm again against the approved details.">Approve the final plan</CardTitle>
          <form action={finaliseAction} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="tripId" value={id} />
            <Field label="Dates"><select className="input" name="dateOptionId" defaultValue={finalDate?.id ?? d.dateScores[0]?.id ?? ''}><option value="">Decide later</option>{d.dateOptions.map((o: any) => <option key={o.id} value={o.id}>{fmtRange(o.start_date, o.end_date)}</option>)}</select></Field>
            <Field label="Destination"><select className="input" name="destinationOptionId" defaultValue={finalDest?.id ?? r.bestOverall?.id ?? ''}><option value="">Decide later</option>{d.destOptions.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></Field>
            <Submit confirm={trip.destination || trip.start_date ? 'Changing approved details re-opens confirmation for every confirmed member. Continue?' : undefined}>{trip.destination || trip.start_date ? 'Change approved plan' : 'Approve and notify everyone'}</Submit>
          </form>
        </Card>
      )}
    </div>
  )
}
