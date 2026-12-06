import Link from 'next/link'
import type { ReactNode } from 'react'
import { isExternal } from '../../lib/format'

/** Erkennt externe Links (neuer Tab, rel=noopener) und interne (Client-Navigation). */
export function SmartLink({ href, children, className, ...rest }: { href: string; children: ReactNode; className?: string; 'aria-label'?: string }) {
  if (isExternal(href) || href.startsWith('mailto:') || href.startsWith('tel:')) {
    const ext = isExternal(href)
    return (
      <a href={href} className={className} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {children}
      </a>
    )
  }
  if (href.startsWith('/go/')) {
    return <a href={href} className={className} rel="nofollow" {...rest}>{children}</a>
  }
  return <Link href={href} className={className} {...rest}>{children}</Link>
}
