import Link from 'next/link'
import { Img } from '../../../components/site/Img'
import { fmtDate } from '../../../lib/format'
import { buildMetadata } from '../../../lib/meta'
import { getProjects } from '../../../lib/payload'

export const generateMetadata = () =>
  buildMetadata({ title: 'Projekte – Eventproduktion, Stagedesign & Brand Experiences', description: 'Ausgewählte Produktionen von CONSTRUCTS: Raves, Club-Takeovers, Lichtkonstruktionen und Brand Activations in Zürich.', path: '/projekte' })

export default async function ProjectsPage() {
  const projects = await getProjects()
  return (
    <section className="page wrap band"><div className="in">
      <h1>Projekte</h1>
      <div className="rows">
        {projects.map((p) => (
          <Link className="row prow" key={p.id} href={`/projekte/${p.slug}`}>
            <h3><span className="yr">{p.dateLabel || (p.date ? fmtDate(p.date) : '')}</span></h3>
            <div>
              <h3>{p.title}</h3>
              <p>{[p.location, p.summary].filter(Boolean).join('. ')}</p>
            </div>
            {p.cover && <Img media={p.cover} className="prow-img" sizes="240px" />}
          </Link>
        ))}
      </div>
    </div></section>
  )
}
