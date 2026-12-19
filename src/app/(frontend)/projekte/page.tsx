import Link from 'next/link'
import { Img } from '../../../components/site/Img'
import { JsonLd } from '../../../components/site/JsonLd'
import { fmtDate } from '../../../lib/format'
import { breadcrumbSchema, collectionSchema } from '../../../lib/schema'
import { buildMetadata } from '../../../lib/meta'
import { getProjects } from '../../../lib/payload'

export const generateMetadata = () =>
  buildMetadata({
    title: 'Projekte – Eventproduktion & Brand Experiences',
    description: 'Referenzen von CONSTRUCTS: Raves, Club-Takeovers, Lichtkonstruktionen, Barbetrieb und Brand Activations in Zürich, mit Ort, Partner und Leistungen.',
    path: '/projekte',
  })

export default async function ProjectsPage() {
  const projects = await getProjects()
  return (
    <section className="page wrap band"><div className="in">
      <h1>Projekte</h1>
      <div className="rows">
        {projects.map((p) => (
          <Link className="row prow" key={p.id} href={`/projekte/${p.slug}`}>
            <span className="yr">{p.dateLabel || (p.date ? fmtDate(p.date) : '')}</span>
            <div>
              <h2>{p.title}</h2>
              <p>{[p.location, p.summary].filter(Boolean).join('. ')}</p>
            </div>
            {p.cover && <Img media={p.cover} className="prow-img" sizes="(max-width:700px) 100vw, 240px" />}
          </Link>
        ))}
      </div>
      <JsonLd data={collectionSchema({ path: '/projekte', name: 'Projekte von CONSTRUCTS', items: projects.map((p) => ({ name: p.title, path: `/projekte/${p.slug}` })) })} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Projekte', path: '/projekte' }])} />
    </div></section>
  )
}
