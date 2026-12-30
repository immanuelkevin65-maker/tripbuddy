import Link from 'next/link'
import { Check, Circle, X } from 'lucide-react'
import { Avatar, Badge, Card, CardTitle, Empty, Field, Notice, PageHeader, Progress } from '@/components/ui'
import { Reveal, Submit } from '@/components/client'
import { inr } from '@/lib/domain/money'
import { integrationStatus } from '@/lib/integrations/channels'
import { myChecklist, readinessData, REMINDER_TYPES } from '@/server/ops'
import { addItemAction, announceAction, packingTemplateAction, reminderAction, removeItemAction, toggleItemAction } from '@/app/actions'
import { withTrip, type PageProps } from '../ctx'

export default async function Ready({ params }: PageProps) {
  const { id } = await params
  const { ctx, r, list } = await withTrip(id, async (q, ctx) => ({ ctx, list: await myChecklist(q, ctx), r: await readinessData(q, ctx) }))
  const { isOrganiser, trip } = ctx
  const open = !trip.closed_at
  const cats = [...new Set(list.items.map((i: any) => i.category))] as string[]
  const done = list.items.filter((i: any) => i.done).length
  const st = integrationStatus()
  const Tick = ({ ok, label }: { ok: boolean; label: string }) => ok ? <Check className="h-4 w-4 text-good" aria-label={label} /> : <Circle className="h-4 w-4 text-line" aria-label={`Not ${label.toLowerCase()}`} />
  return (
    <div className="space-y-6">
      <PageHeader title="Get ready" lead="Is everyone confirmed, paid up and packed? One look before you leave." />
      <Card className={r.issues.length ? 'border-warn/30' : 'border-good/30'}>
        <CardTitle hint={`${r.rows.length} confirmed traveller(s)`}>{r.issues.length ? 'Still open before departure' : 'Everything is in place'}</CardTitle>
        {r.issues.length > 0 && <ul className="mb-4 list-disc space-y-1 pl-5 text-sm">{r.issues.map((i) => <li key={i}>{i}</li>)}</ul>}
        <div className="overflow-x-auto">
          <table className="table-clean w-full min-w-[520px] text-sm">
            <thead><tr><th>Traveller</th><th>Confirmed</th><th>Paid</th><th>Packing</th><th>Open tasks</th></tr></thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.member.id}><td><span className="flex items-center gap-2"><Avatar name={x.member.full_name} color={x.member.avatar_color} size={24} />{x.member.full_name}</span></td>
                  <td><Tick ok label="Confirmed" /></td>
                  <td>{!x.hasDue ? <span className="text-muted">—</span> : x.paid ? <Tick ok label="Paid" /> : <span className="num text-warn">{inr(x.outstanding)} due</span>}</td>
                  <td>{x.packTotal ? <span className="flex items-center gap-2"><Progress value={(x.packed / x.packTotal) * 100} tone={x.packed === x.packTotal ? 'good' : 'accent'} className="w-20" /><span className="num text-xs text-muted">{x.packed}/{x.packTotal}</span></span> : <span className="text-muted">Not started</span>}</td>
                  <td className="num">{x.openTasks || <span className="text-muted">—</span>}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        {r.unconfirmed.length > 0 && <p className="mt-3 text-sm text-muted">Not confirmed: {r.unconfirmed.map((m) => m.full_name).join(', ')}.</p>}
      </Card>

      <Card>
        <CardTitle hint={list.items.length ? `${done} of ${list.items.length} packed. This copy is yours: add or remove anything.` : undefined}
          action={isOrganiser && open && <form action={packingTemplateAction}><input type="hidden" name="tripId" value={id} /><Submit size="sm" variant="outline" confirm={list.hasTemplate ? 'Rebuild the group list? Members keep the copies they already have.' : undefined}>{list.hasTemplate ? 'Rebuild group list' : 'Generate packing list'}</Submit></form>}>My packing list</CardTitle>
        {!list.hasTemplate ? <Empty title="No packing list yet">{isOrganiser ? 'Generate one from the destination, trip length, transport and planned activities.' : 'The organiser has not generated the list yet.'}</Empty> : (
          <>
            <Progress value={list.items.length ? (done / list.items.length) * 100 : 0} tone="good" className="mb-5" />
            <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {cats.map((c) => (
                <div key={c}>
                  <h4 className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">{c}</h4>
                  <ul>
                    {list.items.filter((i: any) => i.category === c).map((i: any) => (
                      <li key={i.id} className="group flex items-center gap-1">
                        <form action={toggleItemAction} className="flex-1"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={i.id} />
                          <button disabled={!open} aria-pressed={i.done} className="flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left text-sm hover:bg-wash">
                            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${i.done ? 'border-good bg-good text-on-accent' : 'border-line bg-raised'}`}>{i.done && <Check className="h-3.5 w-3.5" />}</span>
                            <span className={i.done ? 'text-muted line-through' : ''}>{i.label}</span></button></form>
                        {open && <form action={removeItemAction}><input type="hidden" name="tripId" value={id} /><input type="hidden" name="id" value={i.id} /><button aria-label={`Remove ${i.label}`} className="rounded p-1 text-line hover:text-bad sm:opacity-0 sm:group-hover:opacity-100"><X className="h-3.5 w-3.5" /></button></form>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {open && list.checklistId && <form action={addItemAction} className="mt-5 flex gap-2 border-t border-line pt-4"><input type="hidden" name="tripId" value={id} /><input type="hidden" name="checklistId" value={list.checklistId} />
              <input className="input" name="label" placeholder="Add your own item" aria-label="New item" required /><Submit variant="outline">Add</Submit></form>}
            <p className="mt-3 text-xs text-muted">Built from the destination type, trip length, transport and planned activities. Weather is not checked live.</p>
          </>
        )}
      </Card>

      {isOrganiser && open && (
        <Card id="reminders" className="scroll-mt-20">
          <CardTitle hint="Payment and confirmation reminders go only to the people they apply to.">Reminders and announcements</CardTitle>
          <div className="mb-4 flex flex-wrap gap-2 text-[13px]"><Badge tone="good">In-app: on</Badge><Badge tone={st.email ? 'good' : 'muted'}>Email: {st.email ? 'on' : 'not configured'}</Badge><Badge tone={st.whatsapp ? 'good' : 'muted'}>WhatsApp: {st.whatsapp ? 'on' : 'not configured'}</Badge></div>
          <form action={reminderAction} className="grid gap-3 sm:grid-cols-[14rem_1fr_auto] sm:items-end">
            <input type="hidden" name="tripId" value={id} />
            <Field label="Reminder"><select className="input" name="type">{Object.entries(REMINDER_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Message" hint="Leave empty for the standard wording. Weather updates need your own text."><input className="input" name="text" /></Field>
            <Submit>Send</Submit>
          </form>
          <Reveal label="Post an announcement" className="mt-4">
            <form action={announceAction} className="space-y-3 rounded-2xl bg-wash/60 p-4"><input type="hidden" name="tripId" value={id} />
              <Field label="Title"><input className="input" name="title" required /></Field><Field label="Details"><textarea className="input" name="body" rows={3} /></Field><Submit>Post to everyone</Submit></form>
          </Reveal>
          {(!st.email || !st.whatsapp) && <Notice tone="info" className="mt-4">Channels that are not configured are skipped, and the result message says so. Members choose their channels under <Link href="/settings" className="underline">Profile &amp; settings</Link>.</Notice>}
        </Card>
      )}
    </div>
  )
}
