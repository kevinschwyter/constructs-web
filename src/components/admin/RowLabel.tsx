'use client'
import { useRowLabel } from '@payloadcms/ui'

type Props = { fields?: string[]; fallback?: string }

/** Zeilen-Beschriftung für Arrays: z. B. «Events · /events» statt «Main 01». */
export function RowLabel({ fields = [], fallback = 'Eintrag' }: Props) {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>()
  const parts = fields.map((f) => data?.[f]).filter((v): v is string | number => (typeof v === 'string' && v.trim() !== '') || typeof v === 'number')
  const n = String((rowNumber ?? 0) + 1).padStart(2, '0')
  return <span>{parts.length ? parts.map(String).join(' · ') : `${fallback} ${n}`}</span>
}
