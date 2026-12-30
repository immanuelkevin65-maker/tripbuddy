import Image from 'next/image'
import { ArrowRight, ArrowUpRight, Plane } from 'lucide-react'
import { currentProfile } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'
import { Logo, TopBar } from '@/components/brand'
import { LinkButton } from '@/components/ui'

const journey = [
  ['Invite & confirm', 'One link. Everyone says in, maybe or out, and confirms against the real dates, cost and cancellation terms.'],
  ['Understand the group', 'A two-minute questionnaire becomes a clear picture of what people want, and where they disagree.'],
  ['Decide together', 'Date and destination polls with an explained recommendation. The organiser makes the final call.'],
  ['Budget & advances', 'Per-person cost, advance schedules and a payment ledger where only verified money counts.'],
  ['Plan the days', 'A time-based itinerary you can lock, rearrange and regenerate, plus bookings and tasks.'],
  ['Run the trip', 'Live Trip Mode: what is now, what is next, who to call, and a ten-second expense entry.'],
  ['Settle up', 'Group, shared and personal spending kept apart, settled in the fewest possible transfers.'],
  ['Keep the memories', 'A private shared library with day folders, member folders and a final trip report.'],
] as const

const questions = ['Who hasn’t paid the advance?', 'Three of us don’t want the trek. What could replace it?', 'What’s next, and how long is the drive?', 'Who owes whom?']

function Words({ text, start = 0, className }: { text: string; start?: number; className?: string }) {
  return <>{text.split(' ').map((w, i) => <span key={i} className={`word ${className ?? ''}`} style={{ animationDelay: `${start + i * 70}ms` }}>{w}&nbsp;</span>)}</>
}

export default async function Landing() {
  const profile = await currentProfile()
  const planHref = profile ? '/trips/new' : '/login?next=/trips/new'
  return (
    <div data-theme="hill" className="relative">
      <div className="absolute inset-x-0 top-0 z-40"><TopBar profile={profile} /></div>
      <main>
        <section className="p-2 sm:p-3">
          <div className="photo-reveal relative isolate flex min-h-[640px] flex-col overflow-hidden rounded-[40px] sm:min-h-[92dvh]">
            <Image src="/images/hill.png" alt="" fill priority sizes="100vw" className="ken-burns -z-10 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-paper/80 via-paper/20 to-ink/50" />
            <div className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col justify-between gap-12 px-5 pb-8 pt-32 sm:px-10 sm:pb-10 sm:pt-40">
              <div>
                <p className="eyebrow rise text-ink/60">Group travel, start to finish</p>
                <h1 className="mt-5 max-w-5xl text-[52px] leading-[0.95] sm:text-[96px] lg:text-[118px]">
                  <Words text="Your trip." start={150} /><Words text="Your people." start={330} /><br className="hidden sm:block" />
                  <Words text="One" start={560} /><em className="word text-accent-deep" style={{ animationDelay: '640ms' }}>smart</em>{' '}<Words text="buddy." start={720} />
                </h1>
              </div>
              <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-md rise d-6">
                  <p className="text-[17px] leading-relaxed text-paper [text-shadow:0_1px_20px_rgb(0_0_0/0.25)]">Trip Buddy replaces the group chats, the spreadsheet, the payment reminders and the scattered photo folders with one place the whole group can trust.</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <LinkButton href={planHref} size="lg" className="bg-paper text-ink hover:bg-raised">Plan a trip<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>
                    <LinkButton href={profile ? '/trips' : '/login'} size="lg" variant="ghost" className="border border-paper/40 text-paper backdrop-blur-md hover:bg-paper/15 hover:text-paper">{isDemoMode() ? 'Explore the sample trip' : 'My trips'}</LinkButton>
                  </div>
                </div>

                <div className="ticket glass w-full max-w-sm rounded-[28px] border border-white/60 shadow-[var(--shadow-float)] rise d-7 [--color-paper:transparent]">
                  <div className="flex items-start justify-between p-6 pb-5">
                    <div><p className="eyebrow">From</p><p className="mt-1 font-display text-4xl tracking-tight">MAA</p><p className="text-xs text-muted">Chennai</p></div>
                    <Plane className="mt-6 h-5 w-5 text-accent" aria-hidden />
                    <div className="text-right"><p className="eyebrow">To</p><p className="mt-1 font-display text-4xl tracking-tight">YCD</p><p className="text-xs text-muted">Yercaud</p></div>
                  </div>
                  <div className="ticket-tear" />
                  <div className="grid grid-cols-3 gap-2 p-6 pt-5 text-sm">
                    <div><p className="eyebrow">Dates</p><p className="mt-1 font-medium">12–14 Feb</p></div>
                    <div><p className="eyebrow">Crew</p><p className="num mt-1 font-medium">15 in</p></div>
                    <div><p className="eyebrow">Each</p><p className="num mt-1 font-medium">₹9,000</p></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {isDemoMode() && <p className="mx-auto max-w-2xl px-5 pt-6 text-center text-sm text-muted">Demo mode: sign in as any of the fictional sample people, no password needed. The Yercaud trip, its payments and its bookings are sample data. Nothing real has been booked.</p>}

        <section className="mx-auto grid max-w-[1240px] gap-12 px-5 py-24 sm:px-10 sm:py-32 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="lg:sticky lg:top-28 lg:self-start" data-reveal>
            <p className="eyebrow">The whole journey</p>
            <h2 className="mt-4 text-balance text-[44px] leading-[1] sm:text-[64px]">From the first <em>“who’s in?”</em> to the last photo.</h2>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-muted">Eight steps every group trip goes through. Trip Buddy keeps each one calm, clear and in one place.</p>
          </div>
          <ol className="border-t border-line">
            {journey.map(([title, body], i) => (
              <li key={title} data-reveal style={{ '--delay': `${(i % 3) * 60}ms` } as React.CSSProperties} className="group border-b border-line">
                <div className="flex gap-6 py-7 transition-[padding] duration-500 ease-[var(--ease-out)] group-hover:pl-3 sm:gap-10">
                  <span className="num pt-2 text-sm text-muted transition-colors group-hover:text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex-1">
                    <h3 className="font-display text-[28px] leading-tight tracking-[-0.02em] sm:text-[34px]">{title}</h3>
                    <p className="mt-2 max-w-lg leading-relaxed text-muted">{body}</p>
                  </div>
                  <ArrowUpRight className="mt-3 h-5 w-5 shrink-0 -translate-x-2 text-accent opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" aria-hidden />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="px-2 pb-2 sm:px-3 sm:pb-3">
          <div className="mx-auto grid max-w-[1400px] overflow-hidden rounded-[40px] bg-accent-soft lg:grid-cols-2">
            <div className="photo-frame relative min-h-[420px] lg:min-h-[640px]" data-reveal>
              <Image src="/images/friends.png" alt="A group of friends laughing together at a misty hill viewpoint" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
            <div className="flex flex-col justify-center gap-8 p-8 sm:p-14">
              <div data-reveal>
                <p className="eyebrow text-accent-deep/70">Trip Buddy AI</p>
                <h2 className="mt-4 text-balance text-[40px] leading-[1.02] text-accent-deep sm:text-[54px]">Knows the difference between <em>suggested</em> and <em>done.</em></h2>
                <p className="mt-5 max-w-md leading-relaxed text-accent-deep/75">It answers from your trip’s actual data. It recommends, drafts and calculates, and anything that changes what the group agreed waits for the organiser’s approval.</p>
              </div>
              <ul className="flex flex-col gap-2.5">
                {questions.map((q, i) => (
                  <li key={q} data-reveal style={{ '--delay': `${i * 110}ms` } as React.CSSProperties} className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-[15px] shadow-[var(--shadow-card)] ${i % 2 ? 'self-end rounded-br-md bg-ink text-paper' : 'self-start rounded-bl-md bg-raised text-ink'}`}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <footer className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-8 px-5 py-20 sm:flex-row sm:items-end sm:px-10">
          <div data-reveal>
            <h2 className="text-[44px] leading-[1] sm:text-[72px]">Ready when <em>they</em> are.</h2>
            <LinkButton href={planHref} size="lg" className="mt-8">Start planning<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end"><Logo /><p className="text-sm text-muted">Your trip. Your people. One smart buddy.</p></div>
        </footer>
      </main>
    </div>
  )
}
