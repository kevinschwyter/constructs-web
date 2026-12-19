import { notFound } from 'next/navigation'
import { EventList } from '../../../../components/site/EventList'
import { Img } from '../../../../components/site/Img'
import { JsonLd } from '../../../../components/site/JsonLd'
import { RichText } from '../../../../components/site/RichText'
import { SmartLink } from '../../../../components/site/SmartLink'
import { fmtDate, venueLine } from '../../../../lib/format'
import { buildMetadata } from '../../../../lib/meta'
import { getLabel, getLabels, getPastEvents, getSettings, getUpcomingEvents } from '../../../../lib/payload'
import { breadcrumbSchema, eventSchema, labelSchema } from '../../../../lib/schema'
import Link from 'next/link'

const PLATFORM: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube', soundcloud: 'SoundCloud', spotify: 'Spotify', whatsapp: 'WhatsApp' }

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  try { return (await getLabels()).map((l) => ({ slug: l.slug! })) } catch { return [] }
}

export async function generateMetadata({ params }: Props) {
  const l = await getLabel((await params).slug)
  if (!l) return {}
  return buildMetadata({
    title: `${l.name} – ${l.genre ? `${l.genre} Raves` : 'Raves'} in Zürich`,
    description: `${l.name}${l.genre ? ` (${l.genre})` : ''}: Raves in Zürich, ein Label von CONSTRUCTS. ${l.tagline || ''} Nächste Daten, Line-ups und Tickets.`,
    path: `/labels/${l.slug}`,
    image: l.heroImage,
    imageAlt: `${l.name} – ${l.genre || 'Rave'} in Zürich`,
    seo: l.seo,
  })
}

export default async function LabelPage({ params }: Props) {
  const l = await getLabel((await params).slug)
  if (!l) notFound()
  const [up, past] = await Promise.all([getUpcomingEvents(20, l.id), getPastEvents(12, l.id)])
  return (
    <>
      <section className={`page wrap band label-hero${l.heroImage ? ' has-img' : ''}`}>
        {!l.heroImage && <span className="label-word" aria-hidden="true">{l.name}</span>}
        {l.heroImage && <Img media={l.heroImage} className="label-bg" priority sizes="100vw" />}
        <div className="in">
          <p className="kicker">{l.genre ? `${l.genre}, ` : ''}ein Label von CONSTRUCTS</p>
          <h1 className="h-xxl">{l.name}</h1>
          <p className="lead">{l.tagline}</p>
          <div className="soc soc-inline">
            {(l.socials || []).map((s) => <SmartLink key={s.url} href={s.url} className="btn">{PLATFORM[s.platform || ''] || s.platform}</SmartLink>)}
          </div>
        </div>
      </section>
      <section className="wrap band pt0"><div className="in">
        <h2 className="sec-t">Nächste Events</h2>
        <EventList events={up} empty={`Das nächste ${l.name} Datum wird bald angekündigt. Trag dich unten für den Newsletter ein, dann erfährst du es zuerst.`} />
      </div></section>
      <section className="wrap band pt0"><div className="in two">
        <div>
          <h2 className="sec-t">Über {l.name}</h2>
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
          <h2 className="sec-t">Archiv</h2>
          <ul className="arch">
            {past.map((e) => <li key={e.id}><Link href={`/events/${e.slug}`}><time dateTime={e.startDate} className="yr">{fmtDate(e.startDate)}</time><span className="arch-n">{e.title}</span><span className="muted">{venueLine(e.venue)}</span></Link></li>)}
          </ul>
        </div></section>
      )}
      <JsonLd data={labelSchema(l, await getSettings())} />
      {up.map((e) => <JsonLd key={e.id} data={eventSchema(e, null)} />)}
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: l.name, path: `/labels/${l.slug}` }])} />
    </>
  )
}
