import { requireUser } from '@/lib/auth'
import { SplitShell } from '@/components/split-shell'
import { Card } from '@/components/ui'
import { CreateTripWizard } from '@/components/wizard'
import { createTripAction } from '@/app/actions'

export default async function NewTrip() {
  await requireUser('/trips/new')
  return (
    <SplitShell theme="beach" logoHref="/trips" quote={<>Somewhere out there, a <em>great</em> weekend is waiting.</>} caption="You become the organiser. Everything can be changed later.">
      <p className="eyebrow">New trip</p>
      <h1 className="mt-4 text-[44px] leading-[1] sm:text-[60px]">Start a <em>trip</em></h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">Four short steps, then invite your people.</p>
      <Card className="mt-10"><CreateTripWizard action={createTripAction} /></Card>
    </SplitShell>
  )
}
