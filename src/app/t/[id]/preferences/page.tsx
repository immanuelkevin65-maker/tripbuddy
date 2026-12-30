import { ShieldCheck } from 'lucide-react'
import { Badge, Bar, Card, CardTitle, Empty, Field, Notice, PageHeader, Stat } from '@/components/ui'
import { Reveal, Submit } from '@/components/client'
import { PREF_LABELS, PREF_OPTIONS, type PrefCategory } from '@/lib/domain/constants'
import { inr, rupees } from '@/lib/domain/money'
import { myPreferences, preferenceAnalysis } from '@/server/planning'
import { savePrefsAction } from '@/app/actions'
import { withTrip, type PageProps } from '../ctx'

export default async function Preferences({ params }: PageProps) {
  const { id } = await params
  const { ctx, mine, a } = await withTrip(id, async (q, ctx) => ({ ctx, mine: await myPreferences(q, ctx), a: await preferenceAnalysis(q, ctx) }))
  const { analysis, missing, details } = a
  const has = (c: PrefCategory, o: string) => mine.answers.some((x) => x.category === c && x.option === o)
  const canAnswer = !ctx.trip.closed_at && !['declined', 'withdrawn'].includes(ctx.me.status)
  const form = (
    <form action={savePrefsAction} className="space-y-6">
      <input type="hidden" name="tripId" value={id} />
      {(Object.keys(PREF_OPTIONS) as PrefCategory[]).map((c) => (
        <fieldset key={c}>
          <legend className="label">{PREF_LABELS[c]} <span className="font-normal text-muted">— pick all that apply</span></legend>
          <div className="flex flex-wrap gap-2">{PREF_OPTIONS[c].map((o) => <label key={o} className="chip"><input type="checkbox" name={c} value={o} defaultChecked={has(c, o)} />{o}</label>)}</div>
        </fieldset>
      ))}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Comfortable budget from (₹)"><input className="input" name="budgetMin" inputMode="decimal" defaultValue={mine.pref?.budget_min != null ? rupees(mine.pref.budget_min) : ''} /></Field>
        <Field label="Most I can spend (₹)"><input className="input" name="budgetMax" inputMode="decimal" defaultValue={mine.pref?.budget_max != null ? rupees(mine.pref.budget_max) : ''} /></Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="chip"><input type="checkbox" name="comfortOverCost" defaultChecked={mine.pref?.comfort_over_cost} />I’d pay more for comfort</label>
        <label className="chip"><input type="checkbox" name="prefersEconomy" defaultChecked={mine.pref?.prefers_economy} />Keep it economical</label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Things I like"><textarea className="input" name="likes" rows={2} defaultValue={mine.pref?.likes ?? ''} placeholder="I prefer relaxed trips. I want more time at the stay." /></Field>
        <Field label="Things I’d rather avoid"><textarea className="input" name="dislikes" rows={2} defaultValue={mine.pref?.dislikes ?? ''} placeholder="I don’t like long travel schedules." /></Field>
      </div>
      <Field label="Accessibility, medical or safety needs" hint="Only the organiser sees this. These are treated as requirements, not preferences to be outvoted.">
        <textarea className="input" name="restrictions" rows={2} defaultValue={mine.pref?.restrictions ?? ''} /></Field>
      <Submit>{mine.pref ? 'Update my preferences' : 'Submit my preferences'}</Submit>
    </form>
  )
  return (
    <div className="space-y-6">
      <PageHeader title="Preferences" lead="Two minutes from each person, so the plan fits the group rather than the loudest voice." />
      {canAnswer && (
        <Card className={mine.pref ? '' : 'border-accent/30'}>
          <CardTitle hint="Your individual answers stay private; the group only sees totals.">{mine.pref ? 'Your preferences are in' : 'Tell us what you’d enjoy'}</CardTitle>
          {mine.pref ? <Reveal label="Edit my answers">{form}</Reveal> : form}
        </Card>
      )}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="p-4 sm:p-4"><Stat label="Responses" value={`${analysis.submitted} / ${analysis.eligible}`} /></Card>
        <Card className="p-4 sm:p-4"><Stat label="Top interest" value={analysis.top[0]?.option ?? '—'} sub={analysis.top[0] ? `${analysis.top[0].pct}% of the group` : undefined} /></Card>
        <Card className="p-4 sm:p-4"><Stat label="Median max budget" value={analysis.budget.medianMax != null ? inr(analysis.budget.medianMax) : '—'} sub={analysis.budget.belowTarget ? `${analysis.budget.belowTarget} below the trip target` : 'Everyone can meet the target'} tone={analysis.budget.belowTarget ? 'warn' : undefined} /></Card>
        <Card className="p-4 sm:p-4"><Stat label="Protected needs" value={analysis.protectedNeeds} sub="accessibility / dietary / safety" /></Card>
      </div>
      {analysis.submitted === 0 ? <Empty title="No responses yet">The interest dashboard appears as soon as the first person answers.</Empty> : (
        <>
          <Card className="border-accent/20 bg-accent-soft/40">
            <CardTitle hint="How Trip Buddy reads these answers">What the group is telling us</CardTitle>
            <ul className="list-disc space-y-1.5 pl-5 text-sm">{analysis.explanation.map((e) => <li key={e}>{e}</li>)}</ul>
            {analysis.conflicts.length > 0 && (
              <div className="mt-4 space-y-2">
                {analysis.conflicts.map((c) => <div key={c.a + c.b} className="rounded-2xl bg-raised px-4 py-3 text-sm"><span className="font-medium">{c.a} ({c.aPct}%) vs {c.b} ({c.bPct}%)</span><span className="text-muted"> — {c.note}</span></div>)}
              </div>
            )}
          </Card>
          <div className="grid gap-6 xl:grid-cols-2">
            {(Object.keys(PREF_OPTIONS) as PrefCategory[]).map((c) => (
              <Card key={c}>
                <CardTitle hint="Share of responding members">{PREF_LABELS[c]}</CardTitle>
                <div className="space-y-2.5">{analysis.byCategory[c].filter((s) => s.votes > 0).map((s, i) => <Bar key={s.option} label={s.option} pct={s.pct} strong={i === 0} />)}</div>
              </Card>
            ))}
            <Card>
              <CardTitle hint={`Maximum each person is comfortable with. Trip target: ${inr(ctx.trip.budget_per_person)}`}>Budget comfort</CardTitle>
              <div className="space-y-2.5">{analysis.budget.buckets.map((b) => <Bar key={b.label} label={b.label} pct={analysis.submitted ? Math.round((b.count / analysis.submitted) * 100) : 0} value={b.count} />)}</div>
            </Card>
            <Card>
              <CardTitle>Still to answer</CardTitle>
              {missing.length === 0 ? <p className="text-sm text-good">Everyone has answered.</p> : <div className="flex flex-wrap gap-2">{missing.map((m) => <Badge key={m.id}>{m.full_name}</Badge>)}</div>}
            </Card>
          </div>
        </>
      )}
      {ctx.isOrganiser && details.length > 0 && (
        <Card>
          <CardTitle hint="Visible to you as organiser only"><span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-accent" />Notes and requirements</span></CardTitle>
          {details.some((d: any) => d.restrictions) && <Notice tone="warn" className="mb-4">Plan around these first. A majority vote should never exclude someone with an accessibility, dietary or safety requirement.</Notice>}
          <ul className="divide-y divide-line/70 text-sm">
            {details.filter((d: any) => d.likes || d.dislikes || d.restrictions).map((d: any) => (
              <li key={d.member_id} className="py-3"><div className="font-medium">{d.full_name}</div>
                {d.restrictions && <div className="mt-1 text-warn">Requirement: {d.restrictions}</div>}
                {d.likes && <div className="mt-1"><span className="text-muted">Likes: </span>{d.likes}</div>}
                {d.dislikes && <div className="mt-1"><span className="text-muted">Avoid: </span>{d.dislikes}</div>}</li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
