'use client'
import { useMemo, useState } from 'react'
import { Field } from './ui'
import { Submit } from './client'
import { cn } from '@/lib/cn'

interface Person { id: string; name: string }
interface Existing { id: string; title: string; amount: number; kind: 'group' | 'personal'; split_method: string; category: string; notes: string | null; shares: { memberId: string; share: number }[] }
const METHODS = [['equal', 'Everyone confirmed'], ['selected', 'Only some people'], ['custom', 'Exact amounts'], ['percentage', 'Percentages']] as const

/** Expense entry and correction. The split preview is a convenience; the server recomputes and validates every share. */
export function ExpenseForm({ action, tripId, people, meId, isOrganiser, categories, expense, compact }: {
  action: (fd: FormData) => Promise<void>; tripId: string; people: Person[]; meId: string; isOrganiser: boolean; categories: string[]; expense?: Existing; compact?: boolean
}) {
  const [kind, setKind] = useState<'group' | 'personal'>(expense?.kind ?? 'group')
  const [method, setMethod] = useState(expense && expense.kind === 'group' ? expense.split_method : 'equal')
  const [amount, setAmount] = useState(expense ? String(expense.amount / 100) : '')
  const [picked, setPicked] = useState<Record<string, boolean>>(() => Object.fromEntries(people.map((p) => [p.id, expense ? expense.shares.some((s) => s.memberId === p.id) : false])))
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries((expense?.shares ?? []).map((s) => [s.memberId, String(s.share / 100)])))
  const [more, setMore] = useState(!compact)
  const amt = Number(amount) || 0
  const chosen = people.filter((p) => picked[p.id])
  const sum = useMemo(() => chosen.reduce((a, p) => a + (Number(vals[p.id]) || 0), 0), [chosen, vals])
  const hint = kind === 'personal' ? 'Personal: visible only to you, never part of the group settlement.'
    : method === 'equal' ? (amt && people.length ? `₹${(amt / people.length).toFixed(2)} each across ${people.length} confirmed people.` : `Split equally across ${people.length} confirmed people.`)
    : method === 'selected' ? (chosen.length ? `₹${amt ? (amt / chosen.length).toFixed(2) : '—'} each across ${chosen.length} people.` : 'Tick who shares this.')
    : method === 'custom' ? `Entered ₹${sum.toFixed(2)} of ₹${amt.toFixed(2)}${Math.abs(sum - amt) > 0.004 ? ' — must match exactly' : ' ✓'}`
    : `Entered ${sum}% of 100%${Math.abs(sum - 100) > 0.001 ? ' — must total 100' : ' ✓'}`
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="tripId" value={tripId} />{expense && <input type="hidden" name="id" value={expense.id} />}
      <input type="hidden" name="kind" value={kind} /><input type="hidden" name="splitMethod" value={kind === 'personal' ? 'personal' : method} />
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <Field label="What was it for?"><input className="input" name="title" required defaultValue={expense?.title} placeholder="Group dinner" /></Field>
        <Field label="Amount (₹)"><input className="input num" name="amount" inputMode="decimal" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></Field>
      </div>
      <div role="radiogroup" aria-label="Expense type" className="grid grid-cols-2 gap-1 rounded-full bg-wash p-1 text-sm">
        {(['group', 'personal'] as const).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn('rounded-full py-2 font-medium transition', kind === k ? 'bg-raised shadow-sm' : 'text-muted')}>{k === 'group' ? 'Group expense' : 'Personal (just me)'}</button>
        ))}
      </div>
      {compact && !more && <button type="button" className="text-sm text-accent underline" onClick={() => setMore(true)}>Split differently, add a receipt or change who paid</button>}
      {more && kind === 'group' && (
        <>
          <fieldset>
            <legend className="label">Who shares it?</legend>
            <div className="flex flex-wrap gap-2">{METHODS.map(([k, label]) => <label key={k} className="chip text-[13px]"><input type="radio" checked={method === k} onChange={() => setMethod(k)} />{label}</label>)}</div>
          </fieldset>
          {method !== 'equal' && (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {people.map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-1.5 text-sm">
                  <label className="flex flex-1 items-center gap-2"><input type="checkbox" name="participant" value={p.id} checked={!!picked[p.id]} onChange={(e) => setPicked({ ...picked, [p.id]: e.target.checked })} className="h-4 w-4 accent-[var(--accent)]" />{p.name}</label>
                  {(method === 'custom' || method === 'percentage') && picked[p.id] && <input className="input num h-8 w-24 px-2 text-right" name={`value_${p.id}`} inputMode="decimal" aria-label={`${method === 'custom' ? 'Amount' : 'Percent'} for ${p.name}`} placeholder={method === 'custom' ? '₹' : '%'} value={vals[p.id] ?? ''} onChange={(e) => setVals({ ...vals, [p.id]: e.target.value })} />}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p className="text-[13px] text-muted" aria-live="polite">{hint}</p>
      {more && (
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Category"><select className="input" name="category" defaultValue={expense?.category ?? 'Food'}>{categories.map((c) => <option key={c}>{c}</option>)}</select></Field>
          {!expense && (isOrganiser ? <Field label="Paid by"><select className="input" name="paidBy" defaultValue={meId}>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field> : <input type="hidden" name="paidBy" value={meId} />)}
          {!expense && <Field label="Receipt (optional)"><input className="input" type="file" name="receipt" accept="image/jpeg,image/png,image/webp,application/pdf" /></Field>}
          <Field label="Notes" className="sm:col-span-3"><input className="input" name="notes" defaultValue={expense?.notes ?? ''} /></Field>
          {!expense && isOrganiser && kind === 'group' && <label className="flex items-start gap-2 text-sm sm:col-span-3"><input type="checkbox" name="paidFromPool" className="mt-0.5 h-4 w-4 accent-[var(--accent)]" /><span>Paid from the advances I collected <span className="text-muted">(not from my own pocket)</span></span></label>}
        </div>
      )}
      {expense && <Field label="Why are you correcting it?" hint="Saved in the audit trail with the old and new values"><input className="input" name="reason" required /></Field>}
      <Submit size={compact ? 'lg' : 'md'} className={compact ? 'w-full' : ''}>{expense ? 'Save correction' : 'Add expense'}</Submit>
    </form>
  )
}
