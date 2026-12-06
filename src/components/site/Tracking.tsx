'use client'
/* eslint-disable @typescript-eslint/no-explicit-any */
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { readConsent, type Consent } from './CookieConsent'

type Props = { version: number; ga4Id?: string | null; gtmId?: string | null; metaPixelId?: string | null; tiktokPixelId?: string | null; googleAdsId?: string | null }
const w = () => window as any

function addScript(src: string, id: string) {
  if (document.getElementById(id)) return
  const s = document.createElement('script')
  s.id = id
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

function loadGoogle(ga4Id?: string | null, adsId?: string | null, gtmId?: string | null) {
  const W = w()
  W.dataLayer = W.dataLayer || []
  W.gtag = W.gtag || function () { W.dataLayer.push(arguments) } // eslint-disable-line prefer-rest-params
  // Google Consent Mode v2: Statistik erlaubt, Werbung je nach Marketing-Zustimmung
  W.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
  W.gtag('js', new Date())
  if (ga4Id) {
    W.gtag('config', ga4Id, { anonymize_ip: true, send_page_view: false })
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`, 'ga4')
  }
  if (adsId) W.gtag('config', adsId)
  if (gtmId) {
    W.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`, 'gtm')
  }
}

function loadMeta(id: string) {
  const W = w()
  if (W.fbq) return
  const n: any = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) } // eslint-disable-line prefer-rest-params
  W.fbq = n; W._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []
  addScript('https://connect.facebook.net/en_US/fbevents.js', 'meta-pixel')
  W.fbq('init', id)
}

function loadTikTok(id: string) {
  const W = w()
  if (W.ttq) return
  const q: any[] = []
  const ttq: any = { _q: q }
  ;['page', 'track', 'identify', 'consent', 'grantConsent'].forEach((m) => (ttq[m] = (...a: any[]) => q.push([m, ...a])))
  W.ttq = ttq
  addScript(`https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(id)}&lib=ttq`, 'tt-pixel')
}

export function Tracking(p: Props) {
  const path = usePathname()
  const state = useRef<Consent | null>(null)

  const apply = (c: Consent | null) => {
    state.current = c
    if (!c) return
    if (c.statistics && (p.ga4Id || p.gtmId)) loadGoogle(p.ga4Id, p.googleAdsId, p.gtmId)
    if (c.marketing) {
      if (w().gtag) w().gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' })
      if (p.metaPixelId) loadMeta(p.metaPixelId)
      if (p.tiktokPixelId) loadTikTok(p.tiktokPixelId)
    }
    if (!c.statistics && !c.marketing && (w().gtag || w().fbq)) location.reload() // Widerruf: Skripte entladen
  }

  useEffect(() => {
    apply(readConsent(p.version))
    const on = (e: Event) => apply((e as CustomEvent<Consent>).detail)
    addEventListener('cx-consent', on)
    // Ticket-Klicks als Conversion melden
    const click = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a[data-ticket]') as HTMLAnchorElement | null
      if (!a) return
      const ev = a.dataset.ticket
      w().gtag?.('event', 'begin_checkout', { event_label: ev, items: [{ item_name: ev }] })
      w().fbq?.('track', 'InitiateCheckout', { content_name: ev })
      w().ttq?.track?.('InitiateCheckout', { content_name: ev })
    }
    document.addEventListener('click', click)
    return () => {
      removeEventListener('cx-consent', on)
      document.removeEventListener('click', click)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = state.current
    if (!c) return
    const t = setTimeout(() => {
      if (c.statistics && p.ga4Id) w().gtag?.('event', 'page_view', { page_path: path, page_location: location.href, page_title: document.title })
      if (c.marketing) {
        w().fbq?.('track', 'PageView')
        w().ttq?.page?.()
      }
    }, 50)
    return () => clearTimeout(t)
  }, [path]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}
