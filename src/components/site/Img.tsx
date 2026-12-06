import Image from 'next/image'
import type { Media } from '../../payload-types'
import { isMedia, rel } from '../../lib/format'

/** Responsives Bild aus dem OS (WebP, lazy, mit Alt-Text und Fokuspunkt). */
export function Img({ media, sizes = '100vw', className, priority }: { media: unknown; sizes?: string; className?: string; priority?: boolean }) {
  if (!isMedia(media) || !media.url) return null
  const m = media as Media
  return (
    <Image
      src={rel(m.url!)!}
      alt={m.alt || ''}
      width={m.width || 1600}
      height={m.height || 1000}
      sizes={sizes}
      className={className}
      priority={priority}
      style={{ objectPosition: `${m.focalX ?? 50}% ${m.focalY ?? 50}%` }}
    />
  )
}
