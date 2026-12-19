import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Img } from '../../../../components/site/Img'
import { JsonLd } from '../../../../components/site/JsonLd'
import { RichText } from '../../../../components/site/RichText'
import { fmtDate } from '../../../../lib/format'
import { buildMetadata } from '../../../../lib/meta'
import { getProject, payloadClient } from '../../../../lib/payload'
import { LivePreviewListener } from '../../../../components/site/LivePreviewListener'
import { breadcrumbSchema } from '../../../../lib/schema'
import Link from 'next/link'

type Props = { params: Promise<{ slug: string }> }
const SVC: Record<string, string> = { production: 'Eventproduktion', booking: 'Artist Booking', stage: 'Stage & Lichtdesign', bar: 'Bar & Hospitality', brand: 'Brand Experience', marketing: 'Marketing & Design' }

export async function generateMetadata({ params }: Props) {
  const p = await getProject((await params).slug)
  if (!p) return {}
  const svc = (p.services || []).map((s) => SVC[s] || s)
  return buildMetadata({
    title: `${p.title}${p.location ? ` (${p.location})` : ''} – Projekt`,
    description: [p.summary, p.client ? `Partner: ${p.client}.` : '', svc.length ? `Leistungen: ${svc.join(', ')}.` : ''].filter(Boolean).join(' '),
    path: `/projekte/${p.slug}`,
    image: p.cover,
    seo: p.seo,
    type: 'article',
  })
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const { isEnabled: draft } = await draftMode()
  // Vorschau aus dem OS: auch Entwürfe zeigen
  const p = draft ? (await (await payloadClient()).find({ collection: 'projects', where: { slug: { equals: slug } }, draft: true, overrideAccess: true, limit: 1, depth: 2 })).docs[0] : await getProject(slug)
  if (!p) notFound()
  return (
    <article className="page wrap band"><div className="in">
      {draft && <LivePreviewListener />}
      <nav className="crumbs" aria-label="Brotkrumen"><Link href="/projekte">Projekte</Link></nav>
      <h1>{p.title}</h1>
      <dl className="facts facts-row">
        {(p.dateLabel || p.date) && <div><dt>Datum</dt><dd>{p.dateLabel || fmtDate(p.date!)}</dd></div>}
        {p.location && <div><dt>Ort</dt><dd>{p.location}</dd></div>}
        {p.client && <div><dt>Partner</dt><dd>{p.client}</dd></div>}
        {p.services && p.services.length > 0 && <div><dt>Leistungen</dt><dd>{p.services.map((s) => SVC[s] || s).join(', ')}</dd></div>}
      </dl>
      {p.cover && <Img media={p.cover} className="grp" priority sizes="(max-width:1240px) 100vw, 1240px" />}
      <div className="two">
        <p className="lead">{p.summary}</p>
        <RichText data={p.body} />
      </div>
      {p.gallery && p.gallery.length > 0 && <div className="gal">{p.gallery.map((m, i) => <Img key={i} media={m} sizes="(max-width:700px) 100vw, 33vw" />)}</div>}
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Projekte', path: '/projekte' }, { name: p.title, path: `/projekte/${p.slug}` }])} />
    </div></article>
  )
}
