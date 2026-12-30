import Image from 'next/image'
import { cn } from '@/lib/cn'

const PHOTOS = ['hill', 'beach', 'adventure', 'city', 'neutral'] as const

export function photoFor(theme?: string) {
  return `/images/${PHOTOS.includes(theme as (typeof PHOTOS)[number]) ? theme : 'neutral'}.png`
}

/** Destination photograph chosen by trip theme. Decorative: the trip name sits beside it as text. */
export function Scenery({ theme = 'neutral', className, priority, imgClassName }: { theme?: string; className?: string; priority?: boolean; imgClassName?: string }) {
  return (
    <div className={cn('photo-frame overflow-hidden', className)} aria-hidden>
      <Image src={photoFor(theme)} alt="" fill priority={priority} sizes="(min-width: 1024px) 1200px, 100vw" className={cn('object-cover', imgClassName)} />
    </div>
  )
}
