import Link from 'next/link'
import type { Page } from '../../payload-types'
import { getUpcomingEvents } from '../../lib/payload'
import { faqSchema } from '../../lib/schema'
import { EventList } from './EventList'
import { Img } from './Img'
import { JsonLd } from './JsonLd'
import { RichText } from './RichText'
import { SmartLink } from './SmartLink'

type Block = NonNullable<Page['layout']>[number]

export async function Blocks({ blocks }: { blocks?: Block[] | null }) {
  if (!blocks?.length) return null
  return (
    <>
      {await Promise.all(
        blocks.map(async (b, i) => {
          switch (b.blockType) {
            case 'hero':
              return (
                <section key={i} className="blk-hero wrap band">
                  {b.image && <Img media={b.image} className="blk-hero-bg" priority={i === 0} />}
                  <div className="in">
                    {b.kicker && <p className="kicker">{b.kicker}</p>}
                    <h2 className="h-xl">{b.title}</h2>
                    {b.text && <p className="lead">{b.text}</p>}
                    {b.ctaHref && b.ctaLabel && <SmartLink href={b.ctaHref} className="btn btn-ink btn-lg">{b.ctaLabel}</SmartLink>}
                  </div>
                </section>
              )
            case 'text':
              return (
                <section key={i} className="wrap band-s"><div className="in two">
                  <div>{b.heading && <h2 className="h-m">{b.heading}</h2>}</div>
                  <RichText data={b.body} />
                </div></section>
              )
            case 'events': {
              const labelId = b.label && typeof b.label === 'object' ? b.label.id : b.label || undefined
              const evs = await getUpcomingEvents(b.limit || 6, labelId)
              return (
                <section key={i} className="wrap band-s"><div className="in">
                  {b.heading && <h2 className="h-l">{b.heading}</h2>}
                  <EventList events={evs} />
                </div></section>
              )
            }
            case 'cta':
              return (
                <section key={i} className="wrap band-s"><div className="in cta-box">
                  <h2 className="h-l">{b.title}</h2>
                  {b.text && <p className="lead">{b.text}</p>}
                  <SmartLink href={b.buttonHref} className="btn btn-ink btn-lg">{b.buttonLabel}</SmartLink>
                </div></section>
              )
            case 'gallery':
              return (
                <section key={i} className="wrap band-s"><div className="in">
                  {b.heading && <h2 className="h-l">{b.heading}</h2>}
                  <div className="gal">
                    {(b.images || []).map((m, n) => <Img key={n} media={m} sizes="(max-width:700px) 50vw, 33vw" />)}
                  </div>
                </div></section>
              )
            case 'faq':
              return (
                <section key={i} className="wrap band-s"><div className="in two">
                  <div className="faq-side">
                    <h2 className="h-m">{b.heading}</h2>
                    <p className="muted">Frage nicht dabei? Schreib uns, wir antworten innert einer Arbeitswoche.</p>
                    <p><Link href="/kontakt" className="ulink">Zum Kontakt</Link></p>
                  </div>
                  <div className="faq">
                    {(b.items || []).map((q, n) => (
                      <details key={n}><summary>{q.question}</summary><p>{q.answer}</p></details>
                    ))}
                  </div>
                  <JsonLd data={faqSchema((b.items || []).map((q) => ({ question: q.question, answer: q.answer })))} />
                </div></section>
              )
            case 'newsletter':
              return (
                // Das Formular steht genau einmal pro Seite (im Footer); der Baustein verweist darauf.
                <section key={i} className="wrap band-s"><div className="in two">
                  <div><h2 className="h-m">{b.title}</h2>{b.text && <p className="muted">{b.text}</p>}</div>
                  <p><a href="#news-h" className="btn btn-ink btn-lg">Zum Newsletter</a></p>
                </div></section>
              )
            default:
              return null
          }
        }),
      )}
    </>
  )
}
