import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { currentProfile } from '@/lib/auth'
import { asSystem } from '@/lib/db'
import { Logo } from '@/components/brand'
import { photoFor } from '@/components/scenery'
import { Badge, LinkButton, Notice } from '@/components/ui'
import { Submit } from '@/components/client'
import { TRIP_TYPES } from '@/lib/domain/constants'
import { fmtRange, fmtDate } from '@/lib/time'
import { inr } from '@/lib/domain/money'
import { joinAction } from '@/app/actions'

export default async function Join({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const profile = await currentProfile()
  // Public preview: a SECURITY DEFINER function returns only the headline details for a valid token.
  const [row] = await asSystem((q) => q<{ p: any }>(`select invitation_preview($1) as p`, [token]))
  const p = row?.p
  const member = p && profile ? (await asSystem((q) => q(`select 1 from trip_members where trip_id = $1 and user_id = $2`, [p.trip_id, profile.id]))).length > 0 : false
  const theme = p?.theme ?? 'neutral'

  return (
    <div data-theme={theme} className="relative isolate flex min-h-dvh flex-col p-2 sm:p-3">
      <div className="photo-reveal absolute inset-2 -z-10 overflow-hidden rounded-[32px] sm:inset-3 sm:rounded-[40px]">
        <Image src={photoFor(theme)} alt="" fill priority sizes="100vw" className="ken-burns object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/20 via-ink/10 to-ink/60" />
      </div>

      <header className="px-4 pt-4 sm:px-8 sm:pt-6">
        <div className="glass w-fit rounded-full border border-white/60 py-2 pl-2 pr-4 rise"><Logo /></div>
      </header>

      <main className="flex flex-1 items-center justify-center px-3 py-10">
        {!p ? (
          <div className="rise d-3 w-full max-w-lg rounded-[32px] bg-raised p-8 shadow-[var(--shadow-float)] sm:p-10">
            <p className="eyebrow">Invitation</p>
            <h1 className="mt-4 text-[40px] leading-[1]">This invitation is <em>not valid</em></h1>
            <p className="mt-4 leading-relaxed text-muted">The link may have been revoked. Ask the organiser for a new one.</p>
          </div>
        ) : (
          <article className="ticket rise d-3 w-full max-w-xl overflow-hidden rounded-[32px] bg-raised shadow-[var(--shadow-float)]">
            <div className="p-7 sm:p-10">
              <div className="flex flex-wrap items-center gap-2">
                <span className="eyebrow">You&apos;re invited</span>
                <span className="flex-1" />
                {p.is_sample && <Badge tone="warn">Sample data</Badge>}
                <Badge tone="accent">{TRIP_TYPES[p.trip_type] ?? 'Trip'}</Badge>
              </div>
              <p className="mt-6 text-sm text-muted">{p.organiser} invited {p.invited_name ?? 'you'} to</p>
              <h1 className="mt-2 text-balance text-[38px] leading-[1.02] sm:text-[50px]">{p.name}</h1>
            </div>

            <div className="ticket-tear" />

            <dl className="grid grid-cols-2 gap-x-6 gap-y-6 p-7 sm:p-10">
              <div><dt className="eyebrow">From</dt><dd className="mt-1.5 font-display text-[22px] leading-tight">{p.start_city}</dd></div>
              <div><dt className="eyebrow">To</dt><dd className="mt-1.5 font-display text-[22px] leading-tight">{p.destination ?? <em>To be decided</em>}</dd></div>
              <div><dt className="eyebrow">When</dt><dd className="num mt-1.5 font-medium">{p.start_date ? fmtRange(p.start_date, p.end_date) : `${p.duration_days} days, dates to be voted`}</dd></div>
              <div><dt className="eyebrow">Rough budget</dt><dd className="num mt-1.5 font-medium">{inr(p.budget_per_person)} <span className="text-muted">pp</span></dd></div>
            </dl>

            <div className="flex flex-col gap-5 bg-wash/70 p-7 sm:p-10">
              {p.rsvp_deadline && <p className="text-sm text-muted">Please respond by <span className="font-medium text-ink">{fmtDate(p.rsvp_deadline)}</span>.</p>}
              <Notice tone="info">Joining does not commit you to anything. You choose “in”, “maybe” or “out” on the next screen, and only confirm after seeing the final details and cancellation terms.</Notice>
              {p.closed ? <p className="text-muted">This trip is closed.</p>
                : member ? <LinkButton href={`/t/${p.trip_id}`} size="lg" className="w-full">You&apos;re already on this trip — open it<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>
                : profile ? <form action={joinAction}><input type="hidden" name="token" value={token} /><Submit size="lg" className="w-full">Join as {profile.full_name}<ArrowRight className="arrow h-4 w-4" aria-hidden /></Submit></form>
                : <LinkButton href={`/login?next=/join/${token}`} size="lg" className="w-full">Sign in to join<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>}
            </div>
          </article>
        )}
      </main>
    </div>
  )
}
