import { notFound } from 'next/navigation'
import { EventList } from '../../../../components/site/EventList'
import { Img } from '../../../../components/site/Img'
import { JsonLd } from '../../../../components/site/JsonLd'
import { NewsletterForm } from '../../../../components/site/NewsletterForm'
import { RichText } from '../../../../components/site/RichText'
import { SmartLink } from '../../../../components/site/SmartLink'
import { fmtDate, venueLine } from '../../../../lib/format'
import { buildMetadata } from '../../../../lib/meta'
import { getLabel, getLabels, getPastEvents, getUpcomingEvents } from '../../../../lib/payload'
import { abs } from '../../../../lib/format'
import { breadcrumbSchema } from '../../../../lib/schema'
import Link from 'next/link'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  try { return (await getLabels()).map((l) => ({ slug: l.slug! })) } catch { return [] }
}

export async function generateMetadata({ params }: Props) {
  const l = await getLabel((await params).slug)
  if (!l) return {}
  return buildMetadata({ title: `${l.name} – ${l.genre || 'Events'} in Zürich`, description: l.tagline, path: `/labels/${l.slug}`, image: l.heroImage, seo: l.seo })
}

export default async function LabelPage({ params }: Props) {
  const l = await getLabel((await params).slug)
  if (!l) notFound()
  const [up, past, all] = await Promise.all([getUpcomingEvents(20, l.id), getPastEvents(12, l.id), getLabels()])
  return (
    <>
      <section className="page wrap band label-hero">
        {l.heroImage && <Img media={l.heroImage} className="label-bg" priority />}
        <div className="in">
          <p className="kicker">Ein Label von CONSTRUCTS{l.audience ? ` · ${l.audience}` : ''}</p>
          <h1 className="h-xxl">{l.name}</h1>
          <p className="lead">{l.tagline}</p>
          <div className="soc soc-inline">
            {(l.socials || []).map((s) => <SmartLink key={s.url} href={s.url} className="btn">{s.platform}</SmartLink>)}
          </div>
        </div>
      </section>
      <section className="wrap band pt0"><div className="in">
        <h2 className="h-l">Nächste {l.name} Events</h2>
        <EventList events={up} empty={`Das nächste ${l.name} Datum wird bald angekündigt. Trag dich unten ein, dann bist du zuerst informiert.`} />
      </div></section>
      <section className="wrap band pt0"><div className="in two">
        <div>
          <h2 className="h-m">Über {l.name}</h2>
          {l.facts && l.facts.length > 0 && (
            <dl className="facts">
              {l.facts.map((f) => <div key={f.id}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
            </dl>
          )}
        </div>
        <RichText data={l.description} />
      </div></section>
      {past.length > 0 && (
        <section className="wrap band pt0"><div className="in">
          <h2 className="h-l">Vergangene Events</h2>
          <ul className="arch">
            {past.map((e) => <li key={e.id}><Link href={`/events/${e.slug}`}><span className="yr">{fmtDate(e.startDate)}</span><span className="arch-n">{e.title}</span><span className="muted">{venueLine(e.venue)}</span></Link></li>)}
          </ul>
        </div></section>
      )}
      <section className="wrap band pt0"><div className="in two cta-box brackets">
        <div><h2 className="h-m">{l.name} News</h2><p className="muted">Vorverkauf, Line-ups und Locations zuerst im Postfach.</p></div>
        <NewsletterForm labels={all.filter((x) => x.id === l.id).map((x) => ({ id: x.id, name: x.name }))} source={`label-${l.slug}`} />
      </div></section>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'Brand', name: l.name, description: l.tagline, url: abs(`/labels/${l.slug}`), sameAs: (l.socials || []).map((s) => s.url), parentOrganization: { '@id': abs('/#organization') } }} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: l.name, path: `/labels/${l.slug}` }])} />
    </>
  )
}
