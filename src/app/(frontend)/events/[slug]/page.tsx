import { draftMode } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EventList } from '../../../../components/site/EventList'
import { Img } from '../../../../components/site/Img'
import { JsonLd } from '../../../../components/site/JsonLd'
import { RichText } from '../../../../components/site/RichText'
import { SmartLink } from '../../../../components/site/SmartLink'
import { TicketButton } from '../../../../components/site/TicketButton'
import type { Label } from '../../../../payload-types'
import { abs, fmtDayMonthYear, fmtLong, fmtTime, isVenue, mapsUrl, mediaUrl } from '../../../../lib/format'
import { buildMetadata } from '../../../../lib/meta'
import { getEvent, getSettings, getUpcomingEvents } from '../../../../lib/payload'
import { breadcrumbSchema, eventSchema } from '../../../../lib/schema'
import { StickyCta } from '../../../../components/site/StickyCta'
import { ShareButton } from '../../../../components/site/ShareButton'
import { LivePreviewListener } from '../../../../components/site/LivePreviewListener'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const e = await getEvent(slug)
  if (!e) return {}
  const v = isVenue(e.venue) ? e.venue : null
  const label = e.label && typeof e.label === 'object' ? (e.label as Label) : null
  const past = new Date(e.startDate).getTime() < Date.now() - 6 * 3600e3
  const where = v ? `${v.name}${v.city ? ` ${v.city}` : ''}` : 'Zürich'
  const acts = (e.lineup || []).map((a) => a.name).filter(Boolean)
  const base =
    e.excerpt ||
    `${e.title}${e.subtitle ? ` (${e.subtitle})` : ''} am ${fmtLong(e.startDate)} ab ${fmtTime(e.startDate)} Uhr im ${where}${label?.genre ? `: ${label.genre}` : ''}${acts.length ? ` mit ${acts.join(', ')}` : ''}.`
  const tail = past
    ? ''
    : ({ soon: ' Vorverkauf folgt.', soldout: ' Ausverkauft.', cancelled: ' Abgesagt.', postponed: ' Verschoben.', door: ' Tickets an der Abendkasse.', free: ' Gästeliste und Infos.' } as Record<string, string>)[e.ticketStatus] ??
      `${e.priceFrom != null ? ` Tickets ab CHF ${e.priceFrom}.` : ' Alle Infos und Tickets.'}`
  return buildMetadata({
    title: `${e.title} – ${fmtDayMonthYear(e.startDate)}, ${where}`,
    description: base + tail,
    path: `/events/${e.slug}`,
    image: e.flyer,
    imageAlt: `Flyer ${e.title}, ${fmtLong(e.startDate)}, ${where}`,
    seo: e.seo,
  })
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params
  const { isEnabled: draft } = await draftMode()
  const e = await getEvent(slug, draft)
  if (!e) notFound()
  const v = isVenue(e.venue) ? e.venue : null
  const label = typeof e.label === 'object' ? (e.label as Label) : null
  const past = new Date(e.startDate).getTime() < Date.now() - 6 * 3600e3
  const more = (await getUpcomingEvents(4)).filter((x) => x.id !== e.id).slice(0, 3)

  return (
    <article className="page wrap band evp">
      {draft && <LivePreviewListener />}
      <div className="in">
        <nav className="crumbs" aria-label="Brotkrumen"><Link href="/events">Events</Link>{label && <> / <Link href={`/labels/${label.slug}`}>{label.name}</Link></>}</nav>
        <div className="evp-grid">
          <div className="evp-flyer brackets">
            {mediaUrl(e.flyer) ? <Img media={e.flyer} priority sizes="(max-width:820px) 100vw, 45vw" /> : <div className="evp-noflyer"><span>{e.title}</span></div>}
          </div>
          <div className="evp-info">
            <p className="kicker">{label?.name || 'CONSTRUCTS'}{e.ageLimit ? ` · ${e.ageLimit}` : ''}</p>
            <h1 className="evp-h">{e.title}</h1>
            {e.subtitle && <p className="lead">{e.subtitle}</p>}
            <dl className="facts">
              <div><dt>Datum</dt><dd><time dateTime={e.startDate}>{fmtLong(e.startDate)}</time></dd></div>
              <div><dt>Zeit</dt><dd>{fmtTime(e.startDate)}{e.endDate ? ` – ${fmtTime(e.endDate)}` : ''}</dd></div>
              {v && (
                <div><dt>Location</dt><dd>
                  {v.name}{!v.secretLocation && v.street ? `, ${v.street}` : ''}, {v.zip} {v.city}
                  {v.secretLocation ? <span className="muted"> (genaue Adresse folgt)</span> : <> · <SmartLink href={mapsUrl(v)} className="ulink">Route</SmartLink></>}
                </dd></div>
              )}
              {e.priceFrom != null && <div><dt>Tickets</dt><dd>ab CHF {e.priceFrom}</dd></div>}
            </dl>
            {!past && (
              <div className="evp-cta" id="evp-cta">
                <TicketButton event={e} size="lg" />
                {(e.ticketLinks || []).slice(1).map((t, i) => (
                  <a key={i} className="btn" href={`/go/t/${e.slug}/${i + 1}`} target="_blank" rel="nofollow noopener" data-ticket={e.title}>{t.label || 'Weitere Tickets'}</a>
                ))}
                <a className="btn" href={`/events/${e.slug}/kalender.ics`}>In Kalender</a>
                <ShareButton title={e.title} url={abs(`/events/${e.slug}`)} />
              </div>
            )}
          </div>
        </div>

        {e.lineup && e.lineup.length > 0 && (
          <section className="lineup" aria-labelledby="lu-h">
            <h2 id="lu-h" className="h-m">Line-up</h2>
            <ul className="wall">
              {e.lineup.map((a) => (
                <li key={a.id}>{a.link ? <SmartLink href={a.link}>{a.name}</SmartLink> : a.name}{a.note && <small> {a.note}</small>}</li>
              ))}
            </ul>
          </section>
        )}

        {(e.description || e.excerpt) && (
          <section className="two evp-desc">
            <h2 className="h-m">Infos</h2>
            {e.description ? <RichText data={e.description} /> : <p className="prose">{e.excerpt}</p>}
          </section>
        )}

        {past && (e.aftermovieUrl || (e.gallery && e.gallery.length > 0) || e.recap) && (
          <section className="recap">
            <h2 className="h-m">Rückblick</h2>
            {e.recap && <p className="lead">{e.recap}</p>}
            {e.aftermovieUrl && <p><SmartLink href={e.aftermovieUrl} className="btn btn-ink">Aftermovie ansehen</SmartLink></p>}
            <div className="gal">{(e.gallery || []).map((m, i) => <Img key={i} media={m} sizes="(max-width:700px) 50vw, 33vw" />)}</div>
          </section>
        )}

        {!past && <StickyCta><span>{e.title}</span><TicketButton event={e} /></StickyCta>}

        {more.length > 0 && (
          <section className="band-s">
            <h2 className="h-l">Weitere Events</h2>
            <EventList events={more} />
          </section>
        )}
      </div>
      <JsonLd data={eventSchema(e, await getSettings())} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Events', path: '/events' }, { name: e.title, path: `/events/${e.slug}` }])} />
    </article>
  )
}
