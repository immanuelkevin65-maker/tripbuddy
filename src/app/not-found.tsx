import { ArrowRight } from 'lucide-react'
import { SplitShell } from '@/components/split-shell'
import { LinkButton } from '@/components/ui'

export default function NotFound() {
  return (
    <SplitShell theme="adventure" quote={<>Not all who wander are <em>lost</em>. This page is, though.</>}>
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 text-[44px] leading-[1] sm:text-[60px]">We can&apos;t find <em>that</em></h1>
      <p className="mt-4 text-[17px] leading-relaxed text-muted">The page does not exist, or you are not a member of that trip. If you were invited, open your invitation link again.</p>
      <div className="mt-10 flex flex-wrap gap-3">
        <LinkButton href="/trips" size="lg">My trips<ArrowRight className="arrow h-4 w-4" aria-hidden /></LinkButton>
        <LinkButton href="/" size="lg" variant="outline">Home</LinkButton>
      </div>
    </SplitShell>
  )
}
