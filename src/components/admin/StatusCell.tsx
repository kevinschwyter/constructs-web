'use client'
import type { DefaultCellComponentProps } from 'payload'

type Tone = 'blue' | 'green' | 'amber' | 'red' | 'grey'
type Props = DefaultCellComponentProps & { tones?: Record<string, Tone> }

/** Farbige Status-Pille für Listen (z. B. Ticket-Status, Anfrage-Status). */
export function StatusCell({ cellData, field, tones = {} }: Props) {
  if (cellData == null || cellData === '') return <span className="cx-muted">–</span>
  const options = (field as { options?: { label: unknown; value: string }[] })?.options || []
  const opt = options.find((o) => o.value === cellData)
  const label = typeof opt?.label === 'string' ? opt.label : String(cellData)
  return <span className={`cx-pill cx-pill--${tones[String(cellData)] || 'grey'}`}>{label}</span>
}
