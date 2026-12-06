import { LOGO_PATH } from '../../lib/logo'
export function Mark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <path d={LOGO_PATH} />
    </svg>
  )
}
