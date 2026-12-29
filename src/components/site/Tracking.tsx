'use client'
/* eslint-disable @typescript-eslint/no-explicit-any, prefer-rest-params */
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { readConsent, type Consent } from './CookieConsent'

/**
 * Tracking nach Opt-in (revDSG/DSGVO, Google Consent Mode v2).
 * - Ohne gesetzte ID wird nichts geladen (und das Banner erscheint gar nicht).
 * - Vor der Zustimmung: kein einziger Request an Google, Meta oder TikTok.
 * - Statistik  → GA4 und GTM (falls gesetzt); der Tag Manager lädt nie ohne Statistik-Zustimmung
 * - Marketing  → Google Ads, Meta-Pixel, TikTok-Pixel; Google-Werbesignale nur mit Marketing-Zustimmung
 * - Widerruf   → Seite lädt neu, Skripte sind weg
 *
 * Gemessene Ereignisse (für Kampagnen; in GA4 als «Schlüsselereignis» markieren):
 *   Ticket-Klick   GA4 begin_checkout · Meta InitiateCheckout · TikTok InitiateCheckout
 *   Newsletter     GA4 sign_up        · Meta CompleteRegistration · TikTok CompleteRegistration
 *   Kontakt        GA4 generate_lead  · Meta Lead · TikTok SubmitForm
 *   Smart Link     GA4 smart_link_click
 * Für GTM gehen dieselben Ereignisse zusätzlich als dataLayer-Event «cx_<name>» raus.
 * Andere Komponenten können eigene Ereignisse melden:
 *   window.dispatchEvent(new CustomEvent('cx-track', { detail: { name: 'newsletter_signup', source: 'footer' } }))
 */

type Props = { version: number; ga4Id?: string | null; gtmId?: string | null; metaPixelId?: string | null; tiktokPixelId?: string | null; googleAdsId?: string | null }
type TrackName = 'ticket_click' | 'newsletter_signup' | 'contact_request' | 'smart_link_click'
const w = () => window as any
const clean = (v?: string | null) => (v || '').trim()

function addScript(src: string, id: string) {
  if (document.getElementById(id)) return
  const s = document.createElement('script')
  s.id = id
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

/** gtag-Grundgerüst mit Consent-Standard «alles verweigert» (Consent Mode v2). */
function ensureGtag() {
  const W = w()
  W.dataLayer = W.dataLayer || []
  if (!W.gtag) {
    W.gtag = function () { W.dataLayer.push(arguments) }
    W.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 })
    W.gtag('set', 'ads_data_redaction', true)
    W.gtag('js', new Date())
  }
  return W.gtag
}

function googleConsent(c: Consent) {
  const ads = c.marketing ? 'granted' : 'denied'
  ensureGtag()('consent', 'update', { analytics_storage: c.statistics ? 'granted' : 'denied', ad_storage: ads, ad_user_data: ads, ad_personalization: ads })
}

const configured = new Set<string>()
/** GA4 und Google Ads teilen sich ein einziges gtag.js; jede ID wird einmal konfiguriert. */
function loadGtagId(id: string, cfg?: Record<string, unknown>) {
  if (configured.has(id)) return
  configured.add(id)
  ensureGtag()('config', id, cfg)
  addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`, 'gtag-js')
}

function loadGtm(id: string) {
  if (document.getElementById('gtm')) return
  ensureGtag()
  w().dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`, 'gtm')
}

/** Offizielles Meta-Pixel-Snippet, als Funktion. */
function loadMeta(id: string) {
  const W = w()
  if (W.fbq) return
  const n: any = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }
  W.fbq = n
  if (!W._fbq) W._fbq = n
  n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []
  addScript('https://connect.facebook.net/en_US/fbevents.js', 'meta-pixel')
  W.fbq('init', id)
}

/** Offizielles TikTok-Pixel-Snippet (ttq.load), als Funktion. */
function loadTikTok(id: string) {
  const W = w()
  if (W.ttq?.load) return
  W.TiktokAnalyticsObject = 'ttq'
  const ttq: any = (W.ttq = W.ttq || [])
  ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']
  ttq.setAndDefer = (t: any, e: string) => { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } }
  for (const m of ttq.methods) ttq.setAndDefer(ttq, m)
  ttq.instance = (t: string) => { const e = ttq._i[t] || []; for (const m of ttq.methods) ttq.setAndDefer(e, m); return e }
  ttq.load = (e: string, n?: any) => {
    const r = 'https://analytics.tiktok.com/i18n/pixel/events.js'
    ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r
    ttq._t = ttq._t || {}; ttq._t[e] = +new Date()
    ttq._o = ttq._o || {}; ttq._o[e] = n || {}
    addScript(`${r}?sdkid=${encodeURIComponent(e)}&lib=ttq`, 'tt-pixel')
  }
  ttq.load(id)
}

const MAX_AGE = 365 * 24 * 3600e3 // Einwilligung gilt höchstens 12 Monate (Cookie-Richtlinie)

/** Nur gültige, nicht abgelaufene Einwilligungen zählen (defensiv, unabhängig von readConsent). */
function validConsent(c: Consent | null | undefined, version: number): Consent | null {
  if (!c || typeof c !== 'object' || c.v !== version) return null
  const ts = Date.parse(c.ts)
  if (!Number.isFinite(ts) || Date.now() - ts > MAX_AGE || ts - Date.now() > 24 * 3600e3) return null
  return { v: c.v, statistics: c.statistics === true, marketing: c.marketing === true, ts: c.ts }
}

/** Tracker-Cookies unserer Domain löschen (auch auf der Hauptdomain, z. B. .constructs.ch). */
const STATS_COOKIES = /^(_ga|_ga_.+|_gid|_gat.*)$/
const MKT_COOKIES = /^(_gcl_.+|_fbp|_fbc|_ttp|_tt_enable_cookie|_tt_.+|ttcsid.*)$/
function deleteCookies(re: RegExp) {
  const host = location.hostname
  const parts = host.split('.')
  const domains = ['', host, ...parts.slice(1).map((_, i) => '.' + parts.slice(i).join('.')).filter((d) => d.split('.').length > 2)]
  for (const raw of document.cookie.split(';')) {
    const name = raw.split('=')[0].trim()
    if (!name || !re.test(name)) continue
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ''}`
  }
}

/** Alles stummschalten: Consent auf «denied», Pixel widerrufen, Cookies löschen. */
function silence(stats: boolean, mkt: boolean) {
  const W = w()
  if (W.gtag) W.gtag('consent', 'update', { ...(stats ? { analytics_storage: 'denied' } : {}), ...(mkt ? { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' } : {}) })
  if (mkt) {
    try { W.fbq?.('consent', 'revoke') } catch { /* ignorieren */ }
    try { W.ttq?.revokeConsent?.() } catch { /* ignorieren */ }
  }
  if (stats) deleteCookies(STATS_COOKIES)
  if (mkt) deleteCookies(MKT_COOKIES)
}

export function Tracking(p: Props) {
  const path = usePathname()
  const state = useRef<Consent | null>(null)
  const ids = { ga4: clean(p.ga4Id), gtm: clean(p.gtmId), ads: clean(p.googleAdsId), meta: clean(p.metaPixelId), tt: clean(p.tiktokPixelId) }
  const hasAny = Object.values(ids).some(Boolean)

  // Pro Dienst höchstens eine Seitenansicht pro URL (auch wenn die Zustimmung später erweitert wird)
  const sent = useRef<{ stats?: string; mkt?: string }>({})
  const pageView = () => {
    const c = state.current
    if (!c) return
    const here = location.pathname + location.search
    if (c.statistics && sent.current.stats !== here) {
      sent.current.stats = here
      if (ids.ga4) w().gtag?.('event', 'page_view', { page_path: location.pathname, page_location: location.href, page_title: document.title })
      if (ids.gtm) w().dataLayer?.push({ event: 'cx_page_view', page_path: location.pathname, page_title: document.title })
    }
    if (c.marketing && sent.current.mkt !== here) {
      sent.current.mkt = here
      w().fbq?.('track', 'PageView')
      w().ttq?.page?.()
    }
  }

  const apply = (raw: Consent | null, fromBanner = false) => {
    const before = state.current
    const c = validConsent(raw, p.version)
    state.current = c
    if (!hasAny) return
    // Nicht (mehr) erlaubte Kategorien sofort stummschalten und deren Cookies löschen
    const noStats = !c?.statistics
    const noMkt = !c?.marketing
    if (noStats || noMkt) silence(noStats, noMkt)
    if (!c) return
    const loaded = !!(w().gtag || w().fbq || w().ttq)
    const revoked = !!before && ((before.statistics && noStats) || (before.marketing && noMkt))
    if ((revoked || (noStats && noMkt)) && loaded) {
      state.current = null // bis zum Neuladen keine Ereignisse mehr
      location.reload() // Widerruf: Seite neu laden, damit nur noch Erlaubtes geladen wird
      return
    }
    if (noStats && noMkt) return
    if (ids.ga4 || ids.gtm || (ids.ads && c.marketing)) googleConsent(c)
    if (c.statistics && ids.ga4) loadGtagId(ids.ga4, { send_page_view: false })
    if (c.statistics && ids.gtm) loadGtm(ids.gtm) // Tag Manager nur mit Statistik (wie Banner und Cookie-Richtlinie)
    if (c.marketing) {
      if (ids.ads) loadGtagId(ids.ads)
      if (ids.meta) loadMeta(ids.meta)
      if (ids.tt) loadTikTok(ids.tt)
    }
    if (fromBanner) setTimeout(pageView, 50) // erste Seitenansicht direkt nach der Zustimmung
  }

  /** Ein Ereignis an alle erlaubten Dienste melden. */
  const track = (name: TrackName, d: Record<string, string | undefined> = {}) => {
    const c = state.current
    if (!c || !hasAny) return
    const W = w()
    if (ids.gtm) W.dataLayer?.push({ event: `cx_${name}`, event_name: d.event, event_slug: name === 'ticket_click' ? d.slug : undefined, event_label: d.label, link_slug: name === 'smart_link_click' ? d.slug : undefined, form_source: d.source, inquiry_type: d.type })
    if (c.statistics && ids.ga4 && W.gtag) {
      if (name === 'ticket_click')
        W.gtag('event', 'begin_checkout', { currency: 'CHF', event_name: d.event, event_label: d.label, event_slug: d.slug, items: [{ item_id: d.slug, item_name: d.event, item_brand: d.label, item_category: 'Ticket' }] })
      if (name === 'newsletter_signup') W.gtag('event', 'sign_up', { method: 'newsletter', form_source: d.source })
      if (name === 'contact_request') W.gtag('event', 'generate_lead', { form_name: 'kontakt', inquiry_type: d.type })
      if (name === 'smart_link_click') W.gtag('event', 'smart_link_click', { link_slug: d.slug })
    }
    if (c.marketing) {
      const fb = { ticket_click: 'InitiateCheckout', newsletter_signup: 'CompleteRegistration', contact_request: 'Lead' }[name as string]
      const tt = { ticket_click: 'InitiateCheckout', newsletter_signup: 'CompleteRegistration', contact_request: 'SubmitForm' }[name as string]
      if (fb) W.fbq?.('track', fb, { content_name: d.event || d.source || d.type, content_category: d.label })
      if (tt) W.ttq?.track?.(tt, { content_name: d.event || d.source || d.type, content_category: d.label })
    }
  }

  useEffect(() => {
    if (!hasAny) return
    apply(readConsent(p.version))
    const onConsent = (e: Event) => apply((e as CustomEvent<Consent>).detail, true)
    // Ablauf während eine Seite offen bleibt: stündlich prüfen
    const expiry = setInterval(() => { if (state.current && !validConsent(state.current, p.version)) apply(null) }, 3600e3)
    addEventListener('cx-consent', onConsent)

    // Doppelmeldungen vermeiden (CustomEvent und Ersatz-Erkennung können zusammentreffen)
    const last: Record<string, number> = {}
    const once = (name: TrackName, d: Record<string, string | undefined>) => {
      if (Date.now() - (last[name] || 0) < 5000) return
      last[name] = Date.now()
      track(name, d)
    }

    // Klicks: Ticket-Buttons (Klickzähler /go/t/… bleibt unverändert) und Smart Links
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href') || ''
      const t = href.match(/^\/go\/t\/([^/]+)\/\d+/)
      if (a.dataset.ticket || t) {
        track('ticket_click', { event: a.dataset.ticket || t?.[1], slug: a.dataset.ticketSlug || t?.[1], label: a.dataset.ticketLabel })
        return
      }
      const sl = href.match(/^\/go\/(?!t\/|w\/)([^/?#]+)/)
      if (sl) track('smart_link_click', { slug: sl[1] })
    }
    document.addEventListener('click', onClick, true)

    // Formulare: bevorzugt CustomEvent «cx-track» nach Erfolg; Ersatz: .form-ok bzw. .nl-done erscheint nach dem Absenden
    const onTrack = (e: Event) => {
      const d = ((e as CustomEvent).detail || {}) as { name?: TrackName } & Record<string, string>
      if (d.name) once(d.name, d)
    }
    addEventListener('cx-track', onTrack)
    const onSubmit = (e: SubmitEvent) => {
      const f = e.target as HTMLFormElement | null
      if (!f?.classList) return
      const name: TrackName | null = f.classList.contains('nl') ? 'newsletter_signup' : f.classList.contains('cf') ? 'contact_request' : null
      if (!name) return
      const host = f.parentElement
      const d = name === 'contact_request' ? { type: String(new FormData(f).get('type') || '') } : { source: f.querySelector('input[type=email]')?.id?.replace(/^nl-mail-/, '') }
      if (!host) return
      const obs = new MutationObserver(() => {
        if (host.querySelector(':scope > :is(.form-ok, .nl-done)')) {
          obs.disconnect()
          once(name, d)
        }
      })
      obs.observe(host, { childList: true })
      setTimeout(() => obs.disconnect(), 20000)
    }
    document.addEventListener('submit', onSubmit, true)

    return () => {
      removeEventListener('cx-consent', onConsent)
      clearInterval(expiry)
      removeEventListener('cx-track', onTrack)
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(pageView, 50)
    return () => clearTimeout(t)
  }, [path]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
