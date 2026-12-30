import { redirect } from 'next/navigation'
import { currentUserId, demoPersonas } from '@/lib/auth'
import { isDemoMode } from '@/lib/db'
import { Logo } from '@/components/brand'
import { Avatar, Badge, Card, Field, Notice } from '@/components/ui'
import { Submit } from '@/components/client'
import { demoCreateAction, demoSignInAction, passwordAuthAction } from '../actions'

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = '' } = await searchParams
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : ''
  if (!isDemoMode()) {
    if (await currentUserId()) redirect(safeNext || '/trips')
    return (
      <main className="mx-auto max-w-md px-5 py-14">
        <Logo />
        <h1 className="mt-10 text-3xl">Sign in</h1>
        <Card className="mt-6">
          <form action={passwordAuthAction} className="space-y-4">
            <input type="hidden" name="next" value={safeNext} />
            <Field label="Email"><input className="input" type="email" name="email" required autoComplete="email" /></Field>
            <Field label="Password"><input className="input" type="password" name="password" required minLength={8} autoComplete="current-password" /></Field>
            <Field label="Your name" hint="Only needed when creating an account"><input className="input" name="name" autoComplete="name" /></Field>
            <div className="flex gap-2">
              <Submit name="mode" value="signin" className="flex-1">Sign in</Submit>
              <Submit name="mode" value="signup" variant="outline" className="flex-1">Create account</Submit>
            </div>
          </form>
        </Card>
      </main>
    )
  }
  const people = await demoPersonas()
  return (
    <main className="mx-auto max-w-2xl px-5 py-14" data-theme="hill">
      <Logo />
      <h1 className="mt-10 text-3xl">Who are you today?</h1>
      <p className="mt-2 text-muted">Pick a person to see the app through their eyes. Switch any time from the account menu.</p>
      <Notice tone="warn" className="mt-5">Demo sign-in: no passwords, local data only. These people are fictional sample members. Configure Supabase to use real accounts.</Notice>
      {safeNext.startsWith('/join/') && <Notice tone="info" className="mt-3">You are opening an invitation. Pick someone who is not on that trip yet, or add yourself below.</Notice>}
      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {people.map((p) => (
          <form key={p.id} action={demoSignInAction}>
            <input type="hidden" name="userId" value={p.id} /><input type="hidden" name="next" value={safeNext} />
            <button className="flex w-full items-center gap-3 rounded-2xl border border-line bg-raised px-4 py-3 text-left transition hover:border-accent/60 hover:shadow-sm">
              <Avatar name={p.full_name} color={p.avatar_color} size={38} />
              <span className="flex-1 font-medium">{p.full_name}</span>
              {p.role?.includes('organiser') ? <Badge tone="accent">Organiser</Badge> : p.role ? <Badge>Member</Badge> : <Badge tone="info">New</Badge>}
            </button>
          </form>
        ))}
      </div>
      <Card className="mt-8">
        <h2 className="font-sans text-[15px] font-semibold">Add yourself as a new demo person</h2>
        <form action={demoCreateAction} className="mt-3 flex flex-wrap items-end gap-3">
          <input type="hidden" name="next" value={safeNext} />
          <Field label="Name" className="min-w-40 flex-1"><input className="input" name="name" required minLength={2} placeholder="Your name" /></Field>
          <Field label="Email (optional)" className="min-w-40 flex-1"><input className="input" type="email" name="email" placeholder="you@example.com" /></Field>
          <Submit>Continue</Submit>
        </form>
      </Card>
    </main>
  )
}
