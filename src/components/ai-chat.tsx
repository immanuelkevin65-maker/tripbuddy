'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowUp, Bot, Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Msg { role: 'user' | 'assistant'; content: string; engine?: string | null }

export function AiChat({ tripId, initial, suggestions, ask, online }: { tripId: string; initial: Msg[]; suggestions: string[]; ask?: string; online: boolean }) {
  const router = useRouter()
  const [msgs, setMsgs] = useState<Msg[]>(initial)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  const sentAsk = useRef(false)
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest' }) }, [msgs, busy])

  async function send(q: string) {
    const message = q.trim()
    if (!message || busy) return
    setMsgs((m) => [...m, { role: 'user', content: message }]); setText(''); setBusy(true)
    try {
      const res = await fetch(`/api/t/${tripId}/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) })
      const j = await res.json()
      setMsgs((m) => [...m, { role: 'assistant', content: j.reply ?? `Sorry — ${j.error ?? 'something went wrong'}.`, engine: j.engine }])
      router.refresh() // approvals and the action log may have changed
    } catch { setMsgs((m) => [...m, { role: 'assistant', content: 'I could not reach the server. Please try again.' }]) }
    setBusy(false)
  }
  useEffect(() => { if (ask && !sentAsk.current) { sentAsk.current = true; send(ask); router.replace(`/t/${tripId}/ai`, { scroll: false }) } }, [ask]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex h-[min(70dvh,640px)] flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto pr-1" aria-live="polite">
        {msgs.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Bot className="h-6 w-6" /></span>
            <p className="mt-3 font-display text-xl">Ask about this trip</p>
            <p className="mt-1 max-w-sm text-sm text-muted">{online ? 'I answer from the trip’s real data and ask the organiser before changing anything the group agreed to.' : 'Offline mode: I answer a fixed set of questions from the trip’s real data. Add an AI key for open-ended help.'}</p>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[15px]', m.role === 'user' ? 'rounded-br-md bg-accent text-on-accent' : 'rounded-bl-md bg-wash')}>
              {m.content}
              {m.role === 'assistant' && m.engine && <div className="mt-1.5 text-[11px] uppercase tracking-wide text-muted">{m.engine === 'claude' ? 'Claude' : 'Offline assistant'}</div>}
            </div>
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-muted"><Loader2 className="h-4 w-4 animate-spin" />Checking the trip data…</div>}
        <div ref={end} />
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{suggestions.map((s) => <button key={s} type="button" disabled={busy} onClick={() => send(s)} className="chip shrink-0 text-[13px]">{s}</button>)}</div>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text) }}>
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask Trip Buddy…" aria-label="Message" maxLength={2000} />
        <button disabled={busy || !text.trim()} aria-label="Send" className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-accent text-on-accent disabled:opacity-40"><ArrowUp className="h-5 w-5" /></button>
      </form>
    </div>
  )
}
