import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Blocks } from '../../../components/site/Blocks'
import { JsonLd } from '../../../components/site/JsonLd'
import { fmtDate } from '../../../lib/format'
import { buildMetadata } from '../../../lib/meta'
import { getPage } from '../../../lib/payload'
import { breadcrumbSchema } from '../../../lib/schema'
import { LivePreviewListener } from '../../../components/site/LivePreviewListener'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const p = await getPage((await params).slug)
  if (!p) return {}
  return buildMetadata({
    title: p.title,
    description: p.intro || `${p.title} der CONSTRUCTS GmbH, Eventagentur aus Zürich für Raves, Clubnächte und Brand Experiences.`,
    path: `/${p.slug}`,
    seo: p.seo,
  })
}

export default async function FreePage({ params }: Props) {
  const { slug } = await params
  const { isEnabled } = await draftMode()
  const p = await getPage(slug, isEnabled)
  if (!p) notFound()
  return (
    <>
      {isEnabled && <LivePreviewListener />}
      <section className={`page wrap band ${p.legalNotice ? 'legal' : ''}`}><div className="in">
        <h1 className={p.legalNotice ? 'h-xl' : undefined}>{p.title}</h1>
        {p.intro && <p className="lead">{p.intro}</p>}
        {p.legalNotice && <p className="muted">Stand: {fmtDate(p.updatedAt)}</p>}
      </div></section>
      <Blocks blocks={p.layout} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: p.title, path: `/${p.slug}` }])} />
    </>
  )
}
