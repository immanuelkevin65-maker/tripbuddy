import Image from 'next/image'
import type { ReactNode } from 'react'
import { Logo } from './brand'
import { photoFor } from './scenery'

/** Editorial split layout: a living photograph on one side, the task on the other. */
export function SplitShell({
  theme = 'hill',
  image,
  quote,
  caption,
  children,
  logoHref = '/',
}: {
  theme?: string
  image?: string
  quote: ReactNode
  caption?: ReactNode
  children: ReactNode
  logoHref?: string
}) {
  return (
    <div data-theme={theme} className="flex min-h-dvh flex-col gap-2 p-2 sm:p-3 lg:flex-row lg:gap-3">
      <aside className="photo-reveal relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[32px] p-6 sm:min-h-[360px] sm:p-10 lg:sticky lg:top-3 lg:h-[calc(100dvh-1.5rem)] lg:w-[44%] lg:rounded-[40px]">
        <Image src={image ?? photoFor(theme)} alt="" fill priority sizes="(min-width: 1024px) 44vw, 100vw" className="ken-burns -z-10 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/10 via-transparent to-ink/70" />
        <div className="glass w-fit rounded-full border border-white/60 py-2 pl-2 pr-4 rise"><Logo href={logoHref} /></div>
        <div className="rise d-4 max-w-md">
          <p className="font-display text-[34px] leading-[1.02] tracking-[-0.02em] text-paper [text-shadow:0_2px_30px_rgb(0_0_0/0.3)] sm:text-[48px]">{quote}</p>
          {caption && <p className="mt-4 text-sm text-paper/80">{caption}</p>}
        </div>
      </aside>
      <main className="flex flex-1 items-start justify-center px-3 py-10 sm:px-8 lg:items-center lg:py-16">
        <div className="page-enter w-full max-w-xl">{children}</div>
      </main>
    </div>
  )
}
