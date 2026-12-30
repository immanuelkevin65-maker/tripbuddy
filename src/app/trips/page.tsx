import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import { currentProfile, requireUser } from '@/lib/auth'
import { asUser } from '@/lib/db'
import { myTrips } from '@/server/trips'
import { TopBar } from '@/components/brand'
import { Scenery } from '@/components/scenery'
import { Empty, LinkButton } from '@/components/ui'
import { MEMBER_STATUS, STAGES } from '@/lib/domain/constants'
import { fmtRange } from '@/lib/time'
import { inr } from '@/lib/domain/money'

export default async function Trips() {
  const uid = await requireUser('/trips')
  const [profile, trips] = [await currentProfile(), await asUser(uid, (q) => myTrips(q, uid))]
  const first = profile?.full_name.split(' ')[0]
  return (
    <>
      <TopBar profile={profile} />
      <main className="mx-auto max-w-[1240px] px-5 pb-24 pt-14 sm:px-8 sm:pt-20">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow rise">{first ? `Welcome back, ${first}` : 'Welcome back'}</p>
            <h1 className="mt-4 text-[52px] leading-[0.95] rise d-1 sm:text-[84px]">Your <em>trips</em></h1>
            <p className="mt-4 max-w-md text-[17px] leading-relaxed text-muted rise d-2">Everything you are organising or have been invited to.</p>
          </div>
          <LinkButton href="/trips/new" size="lg" className="rise d-3"><Plus className="h-4 w-4" aria-hidden />New trip</LinkButton>
        </div>
        {trips.length === 0 ? (
          <Empty title="No trips yet">Start one, or open an invitation link someone sent you.</Empty>
        ) : (
          <div className="stagger grid gap-6 md:grid-cols-2">
            {trips.map((t: any) => (
              <Link key={t.id} href={`/t/${t.id}`} data-theme={t.theme} className="group lift relative isolate flex min-h-[420px] flex-col justify-end overflow-hidden rounded-[32px] bg-ink p-7 text-paper shadow-[var(--shadow-card)]">
                <Scenery theme={t.theme} className="absolute inset-0 -z-10" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink/90 via-ink/25 to-ink/45" />
                <div className="absolute inset-x-7 top-7 flex items-start justify-between">
                  <div className="flex flex-wrap gap-2 text-[11px] font-medium uppercase tracking-[0.16em]">
                    <span className="rounded-full bg-paper/20 px-3 py-1 backdrop-blur-md">{STAGES.find((s) => s.key === t.stage)?.label}</span>
                    {t.is_sample && <span className="rounded-full bg-warn-soft/90 px-3 py-1 text-warn">Sample</span>}
                    {t.closed_at && <span className="rounded-full bg-paper/20 px-3 py-1 backdrop-blur-md">Archived</span>}
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-paper text-ink transition-transform duration-700 ease-[var(--ease-spring)] group-hover:rotate-45 group-hover:scale-110"><ArrowUpRight className="h-5 w-5" aria-hidden /></span>
                </div>
                <h2 className="max-w-md text-balance text-[34px] leading-[1.02] text-paper">{t.name}</h2>
                <p className="mt-2 text-sm text-paper/75">{t.destination ?? 'Destination to be decided'} <span className="mx-1 opacity-50">/</span> {fmtRange(t.start_date, t.end_date)}</p>
                <div className="mt-6 grid grid-cols-3 gap-4 border-t border-paper/20 pt-5 text-sm">
                  <div><p className="text-[10px] uppercase tracking-[0.18em] text-paper/60">Role</p><p className="mt-1 font-medium">{t.my_role === 'organiser' ? 'Organiser' : MEMBER_STATUS[t.my_status]?.label}</p></div>
                  <div><p className="text-[10px] uppercase tracking-[0.18em] text-paper/60">Confirmed</p><p className="num mt-1 font-medium">{t.confirmed}</p></div>
                  <div><p className="text-[10px] uppercase tracking-[0.18em] text-paper/60">Per person</p><p className="num mt-1 font-medium">{inr(t.budget_per_person)}</p></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
