import { isDraft } from '../../../../lib/draft'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EventList } from '../../../../components/site/EventList'
import { Img } from '../../../../components/site/Img'
import { JsonLd } from '../../../../components/site/JsonLd'
import { RichText } from '../../../../components/site/RichText'
import { SmartLink } from '../../../../components/site/SmartLink'
import { TicketButton } from '../../../../components/site/TicketButton'
import type { Label } from '../../../../payload-types'
import { abs, fmtDayMonth, fmtDayMonthYear, fmtLong, fmtPrice, fmtTime, isVenue, mapsUrl, mediaUrl } from '../../../../lib/format'
import { buildMetadata } from '../../../../lib/meta'
import { findCurrentEventSlug } from '../../../../lib/eventSlug'
import { getEvent, getSettings, getUpcomingEvents } from '../../../../lib/payload'
import { breadcrumbSchema, eventSchema } from '../../../../lib/schema'
import { StickyCta } from '../../../../components/site/StickyCta'
import { ShareButton } from '../../../../components/site/ShareButton'
import { Countdown } from '../../../../components/site/Countdown'
import { FlyerArt } from '../../../../components/site/FlyerArt'
import { FlyerZoom } from '../../../../components/site/FlyerZoom'
import { LivePreviewListener } from '../../../../components/site/LivePreviewListener'
import { isPastEvent } from '../../../../lib/eventTime'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const e = await getEvent(slug)
  if (!e) return {}
  const v = isVenue(e.venue) ? e.venue : null
  const label = e.label && typeof e.label === 'object' ? (e.label as Label) : null
  const past = isPastEvent(e)
  const where = v ? `${v.name}${v.city ? ` ${v.city}` : ''}` : 'Zürich'
  const acts = (e.lineup || []).map((a) => a.name).filter(Boolean)
  const base =
    e.excerpt ||
    `${e.title}${e.subtitle ? ` (${e.subtitle})` : ''} am ${fmtLong(e.startDate)} ab ${fmtTime(e.startDate)} Uhr im ${where}${label?.genre ? `: ${label.genre}` : ''}${acts.length ? ` mit ${acts.join(', ')}` : ''}.`
  const tail = past
    ? ''
    : ({ soon: ' Vorverkauf folgt.', soldout: ' Ausverkauft.', cancelled: ' Abgesagt.', postponed: ' Verschoben.', door: ' Tickets an der Abendkasse.', free: ' Gästeliste und Infos.' } as Record<string, string>)[e.ticketStatus] ??
      `${e.priceFrom != null ? ` Tickets ab CHF ${fmtPrice(e.priceFrom)}.` : ' Alle Infos und Tickets.'}`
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
  const draft = await isDraft()
  const e = await getEvent(slug, draft)
  if (!e) {
    // Alte Adresse, ohne Datum (/events/mode17) oder mit altem Datum (/events/mode17-26-12-2026) → aktuelles Event
    const alt = draft ? null : await findCurrentEventSlug(slug)
    if (alt) redirect(`/events/${alt}`)
    notFound()
  }
  const v = isVenue(e.venue) ? e.venue : null
  const label = typeof e.label === 'object' ? (e.label as Label) : null
  const past = isPastEvent(e)
  const more = (await getUpcomingEvents(4)).filter((x) => x.id !== e.id).slice(0, 3)

  const flyerSrc = mediaUrl(e.flyer)
  const flyerAlt = (typeof e.flyer === 'object' && e.flyer?.alt) || `Flyer ${e.title}`
  const msLeft = new Date(e.startDate).getTime() - Date.now()
  const showCountdown = !past && msLeft > 0 && msLeft < 30 * 864e5

  return (
    <article className="page wrap band evp">
      {draft && <LivePreviewListener />}
      <div className="in">
        <nav className="crumbs" aria-label="Brotkrumen"><Link href="/events">Events</Link>{label && <> <span aria-hidden="true">/</span> <Link href={`/labels/${label.slug}`}>{label.name}</Link></>}</nav>
        <div className="evp-grid">
          <div className="evp-flyer">
            {flyerSrc ? (
              <FlyerZoom src={flyerSrc} alt={flyerAlt} {...(typeof e.flyer === 'object' ? { width: e.flyer?.width, height: e.flyer?.height } : {})}>
                <Img media={e.flyer} priority sizes="(max-width:820px) 100vw, 45vw" />
              </FlyerZoom>
            ) : (
              <FlyerArt word={label?.name || e.title} date={fmtDayMonth(e.startDate)} />
            )}
          </div>
          <div className="evp-info">
            {label?.genre && <p className="kicker">{label.genre}</p>}
            <h1 className="evp-h">{e.title}</h1>
            {e.subtitle && <p className="lead">{e.subtitle}</p>}
            {showCountdown && <Countdown start={e.startDate} initial={msLeft} />}
            <dl className="facts">
              <div><dt>Datum</dt><dd><time dateTime={e.startDate}>{fmtLong(e.startDate)}</time></dd></div>
              <div><dt>Zeit</dt><dd>{fmtTime(e.startDate)}{e.endDate ? ` – ${fmtTime(e.endDate)}` : ''}</dd></div>
              {v && (
                <div><dt>Location</dt><dd>
                  {v.name}{!v.secretLocation && v.street ? `, ${v.street}` : ''}{(!v.secretLocation && v.zip) || v.city ? `, ${[v.secretLocation ? null : v.zip, v.city].filter(Boolean).join(' ')}` : ''}
                  {v.secretLocation ? <span className="muted"> (genaue Adresse folgt)</span> : <> <SmartLink href={mapsUrl(v)} className="ulink">Route planen</SmartLink></>}
                </dd></div>
              )}
              {e.ageLimit && <div><dt>Alter</dt><dd>{e.ageLimit}</dd></div>}
              {e.priceFrom != null && <div><dt>Tickets</dt><dd>ab CHF {fmtPrice(e.priceFrom)}</dd></div>}
            </dl>
            {!past && (
              <div className="evp-cta" id="evp-cta">
                <div className="evp-buy">
                  <TicketButton event={e} size="lg" />
                  {(e.ticketLinks || []).slice(1).map((t, i) => (
                    <a key={i} className="btn btn-lg" href={`/go/t/${e.slug}/${i + 1}`} target="_blank" rel="nofollow noopener" data-ticket={e.title} data-ticket-slug={e.slug || undefined} data-ticket-label={label?.name}>{t.label || 'Weitere Tickets'}</a>
                  ))}
                </div>
                <div className="evp-tools">
                  <a className="tool" href={`/events/${e.slug}/kalender.ics`}>In Kalender eintragen</a>
                  <ShareButton title={e.title} url={abs(`/events/${e.slug}`)} />
                </div>
              </div>
            )}
          </div>
        </div>

        {e.lineup && e.lineup.length > 0 && (
          <section className="lineup" aria-labelledby="lu-h">
            <h2 id="lu-h" className="sec-t">Line-up</h2>
            <ul className="wall">
              {e.lineup.map((a) => (
                <li key={a.id}>{a.link ? <SmartLink href={a.link}>{a.name}</SmartLink> : a.name}{a.note && <small> {a.note}</small>}</li>
              ))}
            </ul>
          </section>
        )}

        {(e.description || e.excerpt) && (
          <section className="evp-desc" aria-labelledby="info-h">
            <h2 id="info-h" className="sec-t">Infos</h2>
            <div className="evp-desc-t">{e.description ? <RichText data={e.description} /> : <p>{e.excerpt}</p>}</div>
          </section>
        )}

        {past && (e.aftermovieUrl || (e.gallery && e.gallery.length > 0) || e.recap) && (
          <section className="recap" aria-labelledby="rc-h">
            <h2 id="rc-h" className="sec-t">Rückblick</h2>
            {e.recap && <p className="lead">{e.recap}</p>}
            {e.aftermovieUrl && <p><SmartLink href={e.aftermovieUrl} className="btn btn-ink">Aftermovie ansehen</SmartLink></p>}
            <div className="gal">{(e.gallery || []).map((m, i) => <Img key={i} media={m} sizes="(max-width:700px) 100vw, 33vw" />)}</div>
          </section>
        )}

        {!past && (
          <StickyCta>
            <span className="sc-t"><b>{e.title}</b><small>{fmtDayMonth(e.startDate)}{v ? ` · ${v.name}` : ''}</small></span>
            <TicketButton event={e} />
          </StickyCta>
        )}

        {more.length > 0 && (
          <section className="more-evs" aria-labelledby="more-h">
            <h2 id="more-h" className="sec-t">Weitere Events</h2>
            <EventList events={more} />
          </section>
        )}
      </div>
      <JsonLd data={eventSchema(e, await getSettings())} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Events', path: '/events' }, { name: e.title, path: `/events/${e.slug}` }])} />
    </article>
  )
}
