import { FileCheck2 } from 'lucide-react'
import { MoneyBars } from '@/components/charts'
import { Avatar, Badge, Card, CardTitle, Empty, Est, Field, Notice, PageHeader, Stat, buttonClass } from '@/components/ui'
import { Reveal, Submit } from '@/components/client'
import { AMOUNT_STAGES } from '@/lib/domain/constants'
import { inr, rupees } from '@/lib/domain/money'
import { fmtDate, todayStr } from '@/lib/time'
import { integrationStatus, upiLink } from '@/lib/integrations/channels'
import { tripNow } from '@/server/common'
import { budgetData, ledgerData } from '@/server/finance'
import { addBudgetItemAction, paymentLinkAction, refundPaidAction, removeBudgetItemAction, requestAdvancesAction, reviewPaymentAction, submitPaymentAction, updateBudgetItemAction, updateTripAction, withdrawalAction } from '@/app/actions'
import { withTrip, type PageProps } from '../ctx'

const STATUS_TONE: Record<string, string> = { paid: 'good', partially_paid: 'warn', overdue: 'bad', pending: 'info', not_due: 'muted', refunded: 'muted' }
const STAGE_TONE: Record<string, string> = { estimated: 'muted', quoted: 'info', approved: 'warn', booked: 'accent', paid: 'good' }

export default async function Budget({ params }: PageProps) {
  const { id } = await params
  const { ctx, b, l } = await withTrip(id, async (q, ctx) => ({ ctx, b: await budgetData(q, ctx), l: await ledgerData(q, ctx) }))
  const { trip, settings, members, me, isOrganiser } = ctx
  const s = b.summary, closed = !!trip.closed_at
  const name = (mid: string) => members.find((m) => m.id === mid)
  const mine = l.ledgers.find((x) => x.memberId === me.id)
  const withdrawn = members.filter((m) => ['withdrawn', 'declined'].includes(m.status) && l.payments.some((p: any) => p.member_id === m.id && p.status === 'verified') && !l.refunds.some((r: any) => r.member_id === m.id))
  const pay = integrationStatus().payments
  const upi = mine && mine.outstanding > 0 ? upiLink(mine.outstanding, trip.name) : null
  const row = (p: any) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
                <div className="min-w-0 flex-1"><span className="font-medium">{p.full_name}</span> <span className="num">{inr(p.amount)}</span>
                  <div className="text-[13px] text-muted">{fmtDate(p.paid_on)} · {p.method.replace('_', ' ')}{p.reference ? ` · ref ${p.reference}` : ''}{p.note ? ` · ${p.note}` : ''}</div></div>
                {p.proof_path && (isOrganiser || p.member_id === me.id) && <a className={buttonClass({ variant: 'ghost', size: 'sm' })} href={`/api/files/proof/${p.id}`} target="_blank"><FileCheck2 className="h-3.5 w-3.5" />Proof</a>}
                <Badge tone={p.status === 'verified' ? 'good' : p.status === 'rejected' ? 'bad' : 'warn'}>{p.status === 'submitted' ? 'To verify' : p.status === 'verified' ? 'Verified' : 'Not verified'}</Badge>
                {isOrganiser && p.status === 'submitted' && !closed && (
                  <form action={reviewPaymentAction} className="flex items-center gap-1.5">
                    <input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={p.id} />
                    <input className="input h-8 w-36 text-[13px]" name="note" placeholder="Note (optional)" aria-label="Note" />
                    <Submit size="sm" name="decision" value="verified">Verify</Submit><Submit size="sm" variant="danger" name="decision" value="rejected">Reject</Submit>
                  </form>
                )}
              </li>
  )
  return (
    <div className="space-y-6">
      <PageHeader title="Budget" lead="What the trip should cost, what each person owes, and what has actually been received." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4 sm:p-5"><Stat label="Planned total" value={inr(s.totalWithContingency)} sub={`incl. ${settings.contingency_pct}% contingency (${inr(s.contingency)})`} /></Card>
        <Card className="p-4 sm:p-5"><Stat label="Per person" value={inr(s.perPerson)} sub={`${b.headcount} confirmed · target ${inr(trip.budget_per_person)}`} tone={s.overBudget ? 'bad' : 'good'} /></Card>
        <Card className="p-4 sm:p-5"><Stat label={s.variance > 0 ? 'Over group target' : 'Under group target'} value={inr(Math.abs(s.variance))} sub={`Target ${inr(s.targetTotal)}`} tone={s.variance > 0 ? 'bad' : 'good'} /></Card>
        <Card className="p-4 sm:p-5"><Stat label="Collected" value={inr(l.totals.paid)} sub={l.totals.due ? `${inr(l.totals.outstanding)} outstanding` : 'No advance requested'} /></Card>
      </div>
      {b.headcount === 0 && <Notice tone="warn">Nobody is confirmed right now, so per-person figures cannot be worked out.</Notice>}

      <Card>
        <CardTitle hint="Each line shows how firm its number is. The plan uses the firmest figure available: actual, then quoted, then estimated.">Budget lines</CardTitle>
        <div className="mb-4 flex flex-wrap gap-2 text-[13px]">
          {AMOUNT_STAGES.map((st) => <span key={st} className="flex items-center gap-1.5 rounded-full bg-wash px-3 py-1"><Badge tone={STAGE_TONE[st]} className="capitalize">{st}</Badge><span className="num">{inr(s.byStage[st] ?? 0)}</span></span>)}
        </div>
        {b.items.length === 0 ? <Empty title="No budget lines yet">{isOrganiser ? 'Add rough estimates first; replace them with quotes and actuals as they come in.' : 'The organiser has not added the budget yet.'}</Empty> : (
          <>
            {s.byCategory.length > 0 && <MoneyBars data={s.byCategory.map((c) => ({ name: c.category, a: c.current / 100, b: c.estimated / 100 }))} aLabel="Current plan" bLabel="First estimate" />}
            <div className="mt-4 overflow-x-auto">
              <table className="table-clean w-full min-w-[640px] text-sm">
                <thead><tr><th>Item</th><th className="text-right">Estimated</th><th className="text-right">Quoted</th><th className="text-right">Actual</th><th>Basis</th><th>Owner</th>{isOrganiser && <th />}</tr></thead>
                <tbody>
                  {b.items.map((i: any) => (
                    <tr key={i.id}>
                      <td><div className="font-medium">{i.description}</div><div className="text-xs text-muted">{i.category}{!i.is_group && ' · personal, not shared'}</div></td>
                      <td className="num text-right">{inr(i.estimated)}</td><td className="num text-right">{i.quoted != null ? inr(i.quoted) : '—'}</td><td className="num text-right">{i.actual != null ? inr(i.actual) : '—'}</td>
                      <td><Badge tone={STAGE_TONE[i.amount_stage]} className="capitalize">{i.amount_stage}</Badge></td>
                      <td className="text-muted">{name(i.responsible_member_id)?.full_name.split(' ')[0] ?? '—'}</td>
                      {isOrganiser && !closed && <td className="text-right">
                        <details className="relative inline-block text-left"><summary className={buttonClass({ variant: 'ghost', size: 'sm' })}>Edit</summary>
                          <div className="absolute right-0 z-20 mt-1 w-72 rounded-2xl border border-line bg-raised p-4 shadow-xl">
                            <form action={updateBudgetItemAction} className="space-y-2">
                              <input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={i.id} />
                              <Field label="Description"><input className="input" name="description" defaultValue={i.description} /></Field>
                              <div className="grid grid-cols-3 gap-2">
                                <Field label="Est. ₹"><input className="input px-2" name="estimated" defaultValue={rupees(i.estimated)} /></Field>
                                <Field label="Quote ₹"><input className="input px-2" name="quoted" defaultValue={i.quoted != null ? rupees(i.quoted) : ''} /></Field>
                                <Field label="Actual ₹"><input className="input px-2" name="actual" defaultValue={i.actual != null ? rupees(i.actual) : ''} /></Field>
                              </div>
                              <Field label="Basis"><select className="input capitalize" name="amountStage" defaultValue={i.amount_stage}>{AMOUNT_STAGES.map((x) => <option key={x}>{x}</option>)}</select></Field>
                              <Submit size="sm">Save</Submit>
                            </form>
                            <form action={removeBudgetItemAction} className="mt-2"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={i.id} /><Submit size="sm" variant="danger" confirm="Remove this budget line?">Remove</Submit></form>
                          </div>
                        </details></td>}
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="font-medium"><td>Group total</td><td className="num text-right">{inr(s.estimatedTotal)}</td><td /><td className="num text-right">{inr(s.currentTotal)}</td><td colSpan={3} className="text-xs font-normal text-muted">current plan, before contingency</td></tr></tfoot>
              </table>
            </div>
          </>
        )}
        {isOrganiser && !closed && (
          <div className="mt-4 flex flex-wrap gap-6 border-t border-line pt-4">
            <Reveal label="Add a budget line">
              <form action={addBudgetItemAction} className="grid gap-3 sm:grid-cols-4">
                <input type="hidden" name="tripId" value={id} />
                <Field label="Category"><select className="input" name="categoryId">{b.categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
                <Field label="Description" className="sm:col-span-2"><input className="input" name="description" required /></Field>
                <Field label="Estimate (₹)"><input className="input" name="estimated" inputMode="decimal" required /></Field>
                <Field label="Quote (₹, optional)"><input className="input" name="quoted" inputMode="decimal" /></Field>
                <Field label="Owner"><select className="input" name="responsibleMemberId"><option value="">—</option>{members.filter((m) => m.status === 'confirmed').map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></Field>
                <label className="flex items-center gap-2 self-end pb-2.5 text-sm"><input type="checkbox" name="personal" className="h-4 w-4 accent-[var(--accent)]" />Personal (not shared)</label>
                <div className="self-end"><Submit>Add line</Submit></div>
              </form>
            </Reveal>
            <Reveal label="Change target per person" variant="ghost">
              <form action={updateTripAction} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="tripId" value={id} />
                <Field label="Target per person (₹)" hint="Changing this asks confirmed members to reconfirm."><input className="input" name="budget_per_person" defaultValue={rupees(trip.budget_per_person)} /></Field>
                <Submit variant="outline" confirm="Changing the expected cost re-opens confirmation for every confirmed member. Continue?">Update</Submit>
              </form>
            </Reveal>
          </div>
        )}
      </Card>

      <Card id="payments" className="scroll-mt-20">
        <CardTitle hint="A payment counts only after the organiser has checked it arrived. Screenshots are evidence, not proof.">Advance collection</CardTitle>
        {!pay && <Notice tone="info" className="mb-4">No payment gateway is connected, so this is a manual workflow: pay the organiser directly (UPI, bank transfer or cash), record it here with a reference, and the organiser verifies it. Trip Buddy never stores card details or UPI PINs.</Notice>}
        {mine && mine.due > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl bg-accent-soft/60 p-4">
            <div className="flex-1"><div className="text-sm text-muted">Your contribution</div><div className="num font-display text-2xl">{inr(mine.paid)} <span className="text-base text-muted">of {inr(mine.due)} verified</span></div>
              {mine.awaitingVerification > 0 && <div className="text-sm text-warn">{inr(mine.awaitingVerification)} waiting for the organiser to verify</div>}
              {mine.outstanding > 0 && mine.nextDue && <div className="text-sm text-muted">Next due {fmtDate(mine.nextDue)}</div>}</div>
            <Badge tone={STATUS_TONE[mine.status]}>{l.labels[mine.status]}</Badge>
            {upi && <a href={upi} className={buttonClass({ variant: 'outline', size: 'sm' })}>Open UPI app</a>}
            {pay && mine.outstanding > 0 && <form action={paymentLinkAction}><input type="hidden" name="tripId" value={id} /><input type="hidden" name="amount" value={rupees(mine.outstanding)} /><Submit size="sm">Pay online</Submit></form>}
          </div>
        )}
        {l.ledgers.length === 0 ? <Empty title="No advance requested yet">{isOrganiser ? 'Request an advance once people have confirmed.' : 'You will be notified when the organiser asks for an advance.'}</Empty> : (
          <div className="overflow-x-auto">
            <table className="table-clean w-full min-w-[620px] text-sm">
              <thead><tr><th>Member</th><th className="text-right">Expected</th><th className="text-right">Verified</th><th className="text-right">To verify</th><th className="text-right">Outstanding</th><th>Status</th></tr></thead>
              <tbody>
                {l.ledgers.map((x) => { const m = name(x.memberId)!; return (
                  <tr key={x.memberId}><td><span className="flex items-center gap-2"><Avatar name={m.full_name} color={m.avatar_color} size={24} />{m.full_name}{['withdrawn', 'declined'].includes(m.status) && <Badge tone="bad">Withdrawn</Badge>}</span></td>
                    <td className="num text-right">{inr(x.due)}</td><td className="num text-right">{inr(x.paid)}</td><td className="num text-right">{x.awaitingVerification ? inr(x.awaitingVerification) : '—'}</td>
                    <td className="num text-right font-medium">{x.outstanding ? inr(x.outstanding) : '—'}</td><td><Badge tone={STATUS_TONE[x.status]}>{l.labels[x.status]}</Badge></td></tr>) })}
              </tbody>
              <tfoot><tr className="font-medium"><td>Total</td><td className="num text-right">{inr(l.totals.due)}</td><td className="num text-right">{inr(l.totals.paid)}</td><td className="num text-right">{inr(l.totals.awaiting)}</td><td className="num text-right">{inr(l.totals.outstanding)}</td><td /></tr></tfoot>
            </table>
          </div>
        )}
        {!closed && (
          <div className="mt-4 flex flex-wrap gap-6 border-t border-line pt-4">
            <Reveal label={isOrganiser ? 'Record a payment received' : 'I have paid — record it'} variant="primary" size="md">
              <form action={submitPaymentAction} className="grid gap-3 sm:grid-cols-3">
                <input type="hidden" name="tripId" value={id} />
                {isOrganiser && <Field label="From"><select className="input" name="memberId" defaultValue={me.id}>{members.filter((m) => m.status !== 'invited').map((m) => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select></Field>}
                <Field label="Amount (₹)"><input className="input" name="amount" inputMode="decimal" required defaultValue={!isOrganiser && mine?.outstanding ? rupees(mine.outstanding) : ''} /></Field>
                <Field label="Method"><select className="input" name="method"><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="cash">Cash</option><option value="other">Other</option></select></Field>
                <Field label="Reference / UTR number"><input className="input" name="reference" /></Field>
                <Field label="Paid on"><input className="input" type="date" name="paidOn" defaultValue={todayStr(tripNow(trip))} /></Field>
                <Field label="Proof (optional)" hint="JPG, PNG or PDF, up to 10 MB"><input className="input" type="file" name="proof" accept="image/jpeg,image/png,image/webp,application/pdf" /></Field>
                <div className="sm:col-span-3"><Submit>Record payment</Submit>{isOrganiser && <span className="ml-3 text-sm text-muted">It is saved as “to verify”; verify it below once you have checked your account.</span>}</div>
              </form>
            </Reveal>
            {isOrganiser && (
              <Reveal label="Request an advance" variant="outline" size="md">
                <form action={requestAdvancesAction} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="tripId" value={id} />
                  <Field label="Per person (₹)"><input className="input w-32" name="amount" inputMode="decimal" required defaultValue={settings.advance_amount ? rupees(settings.advance_amount) : ''} /></Field>
                  <Field label="Instalments"><input className="input w-24" type="number" name="instalments" min={1} max={6} defaultValue={1} /></Field>
                  <Field label="First due date"><input className="input" type="date" name="firstDue" required defaultValue={settings.advance_deadline ?? ''} /></Field>
                  <Field label="Days between"><input className="input w-24" type="number" name="gapDays" min={1} defaultValue={14} /></Field>
                  <Submit>Request &amp; notify</Submit>
                  <p className="basis-full text-[13px] text-muted">Creates a schedule for every confirmed member who does not have one yet — run it again when someone joins late.</p>
                </form>
              </Reveal>
            )}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle hint="Every claim, verification and rejection is kept, with who did it.">Payment records</CardTitle>
        {l.payments.length === 0 ? <Empty title="No payments recorded yet" /> : (
          <>
            <ul className="divide-y divide-line/70">{l.payments.slice(0, 6).map(row)}</ul>
            {l.payments.length > 6 && <details className="mt-2"><summary className="text-sm text-accent underline">Show {l.payments.length - 6} earlier record(s)</summary><ul className="divide-y divide-line/70">{l.payments.slice(6).map(row)}</ul></details>}
          </>
        )}
      </Card>

      {(withdrawn.length > 0 || l.refunds.length > 0) && (
        <Card>
          <CardTitle hint={settings.cancellation_policy ?? 'No cancellation policy has been written for this trip.'}>Withdrawals and refunds</CardTitle>
          {isOrganiser && withdrawn.map((m) => { const paid = l.ledgers.find((x) => x.memberId === m.id)?.paid ?? 0; return (
            <form key={m.id} action={withdrawalAction} className="mb-3 flex flex-wrap items-end gap-3 rounded-2xl bg-warn-soft/60 p-4 text-sm">
              <input type="hidden" name="tripId" value={id} /><input type="hidden" name="memberId" value={m.id} />
              <div className="min-w-48 flex-1"><span className="font-medium">{m.full_name}</span> withdrew after paying {inr(paid)}. Decide what to refund; the rest is kept and shared among the remaining members.</div>
              <Field label="Refund (₹)"><input className="input w-28" name="refund" defaultValue={rupees(paid)} required /></Field>
              <Field label="Reason"><input className="input w-52" name="reason" placeholder="e.g. cancellation charge" /></Field>
              <Submit>Process</Submit>
            </form>) })}
          <ul className="divide-y divide-line/70 text-sm">
            {l.refunds.map((r: any) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5"><span className="min-w-0 flex-1"><span className="font-medium">{r.full_name}</span> <span className="num">{inr(r.amount)}</span><span className="text-muted"> · {r.reason}</span></span>
                <Badge tone={r.status === 'paid' ? 'good' : r.status === 'retained' ? 'muted' : 'warn'}>{r.status === 'pending' ? 'Refund pending' : r.status === 'paid' ? 'Refunded' : r.status === 'retained' ? 'Kept under policy' : r.status}</Badge>
                {isOrganiser && r.status === 'pending' && !closed && <form action={refundPaidAction} className="flex gap-1.5"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={r.id} /><input className="input h-8 w-36 text-[13px]" name="reference" placeholder="Transfer reference" aria-label="Transfer reference" /><Submit size="sm">Mark refunded</Submit></form>}</li>
            ))}
          </ul>
        </Card>
      )}
      <p className="text-xs text-muted">Figures marked <Est /> elsewhere are plans. On this page, “Verified” means the organiser confirmed receipt; nothing here is confirmed by a bank or payment provider.</p>
    </div>
  )
}
