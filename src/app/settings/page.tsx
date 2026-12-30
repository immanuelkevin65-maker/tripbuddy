import { currentProfile, requireUser } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'
import { integrationStatus } from '@/lib/integrations/channels'
import { TopBar } from '@/components/brand'
import { Avatar, Card, CardTitle, Field, PageHeader } from '@/components/ui'
import { Submit } from '@/components/client'
import { updateProfileAction } from '@/app/actions'

function Toggle({ name, label, defaultChecked, locked }: { name?: string; label: string; defaultChecked?: boolean; locked?: boolean }) {
  return (
    <label className="group flex cursor-pointer items-center justify-between gap-4 py-4">
      <span className="text-[15px]">{label}</span>
      <span className="relative inline-flex">
        <input type="checkbox" name={name} defaultChecked={locked || defaultChecked} disabled={locked} className="peer sr-only" />
        <span className="h-7 w-12 rounded-full bg-line transition-colors duration-300 peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent peer-disabled:opacity-60" />
        <span className="absolute left-1 top-1 h-5 w-5 rounded-full bg-raised shadow-sm transition-transform duration-500 ease-[var(--ease-spring)] peer-checked:translate-x-5" />
      </span>
    </label>
  )
}

export default async function Settings() {
  await requireUser('/settings')
  const p = (await currentProfile())!
  const st = integrationStatus()
  const rows: [string, boolean, string, string][] = [
    ['Database & sign-in', st.supabase, 'Supabase connected', 'Demo mode: embedded database, passwordless sample sign-in'],
    ['AI assistant', st.ai, 'Claude API connected', 'Offline assistant: rule-based answers from trip data'],
    ['Email', st.email, 'Resend connected', 'Not configured: reminders are in-app only'],
    ['WhatsApp', st.whatsapp, 'Business API connected', 'Not configured: share links open WhatsApp for you to send'],
    ['Payments', st.payments, 'Razorpay keys present', 'Not configured: manual proof and organiser verification'],
    ['Maps', st.maps, 'Google Maps key present', 'Not configured: plain map search links, no live travel times'],
  ]
  return (
    <>
      <TopBar profile={p} />
      <main className="page-enter mx-auto flex max-w-[1080px] flex-col gap-6 px-5 pb-20 pt-14 sm:px-8">
        <PageHeader eyebrow="Account" title="Profile & settings" />

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card>
            <div className="mb-8 flex items-center gap-5">
              <Avatar name={p.full_name} color={p.avatar_color} size={64} />
              <div className="min-w-0">
                <p className="truncate font-display text-[28px] leading-tight">{p.full_name}</p>
                {p.email && <p className="truncate text-sm text-muted">{p.email}</p>}
              </div>
            </div>
            <form action={updateProfileAction} className="flex flex-col gap-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Name"><input className="input" name="full_name" defaultValue={p.full_name} required /></Field>
                <Field label="Phone" hint="Shown to trip members in the contact list"><input className="input" name="phone" defaultValue={p.phone ?? ''} /></Field>
              </div>
              <fieldset>
                <legend className="label">Reminders</legend>
                <div className="divide-y divide-line border-y border-line">
                  <Toggle label="In-app notifications (always on)" locked />
                  <Toggle name="email" label={`Email${p.email ? ` to ${p.email}` : ''}`} defaultChecked={!!p.notification_prefs.email} />
                  <Toggle name="whatsapp" label="WhatsApp to my phone number" defaultChecked={!!p.notification_prefs.whatsapp} />
                </div>
              </fieldset>
              <Submit className="self-start">Save changes</Submit>
            </form>
          </Card>

          <Card>
            <CardTitle hint="Set by whoever runs this app. Anything not connected falls back to a manual workflow.">Integrations</CardTitle>
            <ul className="divide-y divide-line">
              {rows.map(([name, ok, yes, no]) => (
                <li key={name} className="flex items-start gap-4 py-4">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${ok ? 'bg-good shadow-[0_0_0_4px_var(--color-good-soft)]' : 'bg-line'}`} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{name} <span className="sr-only">{ok ? '(on)' : '(off)'}</span></p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{ok ? yes : no}</p>
                  </div>
                </li>
              ))}
            </ul>
            {isDemoMode() && <p className="mt-4 text-sm text-muted">To reset the demo data, stop the app and run <code className="rounded-md bg-wash px-1.5 py-0.5 font-mono text-[13px]">npm run demo:reset</code>.</p>}
          </Card>
        </div>
      </main>
    </>
  )
}
