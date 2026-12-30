import { CalendarCheck, Camera, HandCoins, ListChecks, MapPinned, MessagesSquare, Sparkles, Users } from 'lucide-react'
import { currentProfile } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'
import { TopBar } from '@/components/brand'
import { Scenery } from '@/components/scenery'
import { Badge, Card, LinkButton } from '@/components/ui'

const journey = [
  [Users, 'Invite & confirm', 'One link. Everyone says in, maybe or out — and confirms against the real dates, cost and cancellation terms.'],
  [Sparkles, 'Understand the group', 'A two-minute questionnaire turns into a clear picture of what people want, and where they disagree.'],
  [CalendarCheck, 'Decide together', 'Date and destination polls with an explained recommendation. The organiser makes the final call.'],
  [HandCoins, 'Budget & advances', 'Per-person cost, advance schedules and a payment ledger where only verified money counts.'],
  [MapPinned, 'Plan the days', 'A time-based itinerary you can lock, rearrange and regenerate, plus bookings and tasks.'],
  [ListChecks, 'Run the trip', 'Live Trip Mode: what is now, what is next, who to call, and a ten-second expense entry.'],
  [MessagesSquare, 'Settle up', 'Group, shared-by-some and personal spending kept apart, settled in the fewest possible transfers.'],
  [Camera, 'Keep the memories', 'A private shared library with day folders, member folders and a final trip report.'],
] as const

export default async function Landing() {
  const profile = await currentProfile()
  return (
    <div data-theme="hill">
      <TopBar profile={profile} />
      <main>
        <section className="relative overflow-hidden">
          <Scenery theme="hill" className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-paper/70 via-paper/30 to-transparent" />
          <div className="relative mx-auto max-w-[1100px] px-5 pb-40 pt-16 sm:pt-24">
            <Badge tone="accent" className="mb-5">Group trips, start to finish</Badge>
            <h1 className="max-w-3xl text-[44px] leading-[1.05] sm:text-[64px]">Your Trip. Your People.<br />One Smart Buddy.</h1>
            <p className="mt-5 max-w-xl text-lg text-ink/75">Trip Buddy replaces the WhatsApp threads, the spreadsheet, the payment reminders and the scattered photo folders with one place the whole group can trust.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href={profile ? '/trips/new' : '/login?next=/trips/new'} size="lg">Plan a trip</LinkButton>
              <LinkButton href={profile ? '/trips' : '/login'} size="lg" variant="outline">{isDemoMode() ? 'Explore the sample trip' : 'My trips'}</LinkButton>
            </div>
            {isDemoMode() && <p className="mt-4 max-w-xl text-sm text-ink/60">Demo mode: sign in as any of the fictional sample people, no password needed. The Yercaud trip, its payments and its bookings are sample data — nothing real has been booked.</p>}
          </div>
        </section>
        <section className="mx-auto -mt-24 max-w-[1100px] px-5 pb-20">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {journey.map(([Icon, title, body], i) => (
              <Card key={title} className="relative">
                <span className="num absolute right-5 top-5 text-xs text-muted">{String(i + 1).padStart(2, '0')}</span>
                <Icon className="h-6 w-6 text-accent" aria-hidden />
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted">{body}</p>
              </Card>
            ))}
          </div>
          <div className="mt-12 grid gap-6 rounded-[28px] bg-accent-deep p-8 text-on-accent sm:grid-cols-[1.2fr_1fr] sm:p-12">
            <div>
              <h2 className="text-3xl">An assistant that knows the difference between suggested and done.</h2>
              <p className="mt-3 text-on-accent/75">Trip Buddy answers from your trip’s actual data. It recommends, drafts and calculates — and anything that changes what the group has agreed to waits for the organiser’s approval, with a log of who approved what.</p>
            </div>
            <ul className="space-y-3 text-sm text-on-accent/85">
              {['“Who hasn’t paid the advance?”', '“Three of us don’t want the trek — what could replace it?”', '“What’s next, and how long is the drive?”', '“Who owes whom?”'].map((q) => <li key={q} className="rounded-2xl bg-raised/10 px-4 py-3">{q}</li>)}
            </ul>
          </div>
        </section>
      </main>
    </div>
  )
}
