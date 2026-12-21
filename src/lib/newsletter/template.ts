/**
 * HTML- und Text-Vorlagen für alle Newsletter-Mails (Kampagnen und Willkommensmail).
 *
 * Technik: Tabellen-Layout, Inline-Styles, max. 600 px, System-Schriften,
 * Bilder mit absoluter URL und festen Massen, versteckter Vorschautext,
 * Outlook-Fallbacks per Conditional Comments. Das Design ist bewusst dunkel
 * (Marke) und deklariert `color-scheme: dark`, damit Apple Mail & Co. es nicht umfärben.
 *
 * Alle Texte aus dem OS werden escaped. Platzhalter `%%UNSUB%%` und `%%GREETING%%`
 * werden pro Empfänger ersetzt (siehe personalize()).
 */

export type MailImage = { src: string; width: number; height: number; alt: string }
export type MailTicket = { label: string; href: string | null; state: 'buy' | 'muted' | 'off'; note?: string }
export type MailEvent = {
  title: string
  subtitle?: string
  date: string // «SA 31.01.2027 · 23:00»
  venue?: string
  label?: string
  lineup?: string
  excerpt?: string
  image?: MailImage
  url: string
  ticket: MailTicket
}
export type MailShell = {
  siteUrl: string
  logoUrl: string
  privacyUrl: string
  company: { name: string; street?: string; zip?: string; city?: string; email?: string }
  socials: { label: string; url: string }[]
}
export type CampaignContent = {
  subject: string
  preheader?: string
  eyebrow?: string
  intro?: string
  events: MailEvent[]
  textTitle?: string
  text?: string
  cta?: { label: string; url: string } | null
}

export const UNSUB = '%%UNSUB%%'
export const GREETING = '%%GREETING%%'

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI','Helvetica Neue',Helvetica,Arial,sans-serif"
const C = {
  bg: '#000000',
  card: '#0d0d0d',
  line: '#262626',
  ink: '#ffffff',
  text: '#d9d9d9',
  mute: '#9a9a9a',
  soft: '#6f6f6f',
}

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Nur http(s)- und mailto-Links zulassen (kein javascript: o. ä.). */
export const safeUrl = (u: unknown) => {
  const s = String(u ?? '').trim()
  return /^(https?:\/\/|mailto:)/i.test(s) ? s : ''
}

/** Freitext → Absätze (Leerzeile) und Zeilenumbrüche, URLs werden klickbar. */
function paragraphs(text: string, style: string) {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((p) => {
      const html = esc(p.trim())
        .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, `<a href="$1" style="color:${C.ink};text-decoration:underline;">$1</a>`)
        .replace(/\n/g, '<br>')
      return `<p style="${style}">${html}</p>`
    })
    .join('')
}
const textParas = (t: string) => t.trim().split(/\n\s*\n/).map((p) => p.trim()).join('\n\n')

/** «Bulletproof» Button: funktioniert auch in Outlook (Padding-Trick), Fläche komplett klickbar. */
function button(label: string, href: string, kind: 'solid' | 'outline' = 'solid') {
  const bg = kind === 'solid' ? C.ink : C.bg
  const fg = kind === 'solid' ? '#000000' : C.ink
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="border-collapse:separate;"><tr><td style="border-radius:999px;background:${bg};border:1px solid ${C.ink};" bgcolor="${bg}">` +
    `<a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${FONT};font-size:14px;line-height:16px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${fg};text-decoration:none;border-radius:999px;mso-padding-alt:0;">` +
    `<!--[if mso]><i style="mso-font-width:150%;mso-text-raise:21pt" hidden>&emsp;</i><![endif]--><span style="mso-text-raise:10pt;color:${fg};">${esc(label)}</span><!--[if mso]><i style="mso-font-width:150%;" hidden>&emsp;&#8203;</i><![endif]-->` +
    `</a></td></tr></table>`
}

function pill(label: string) {
  return `<span style="display:inline-block;border:1px solid ${C.line};border-radius:999px;padding:5px 10px;font-family:${FONT};font-size:11px;line-height:12px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:${C.text};">${esc(label)}</span>`
}

function ticketBlock(t: MailTicket, detailsUrl: string) {
  const details = `<a href="${esc(detailsUrl)}" target="_blank" style="font-family:${FONT};font-size:14px;line-height:20px;color:${C.ink};text-decoration:underline;">Details</a>`
  let main: string
  if (t.state === 'buy' && t.href) main = button(t.label, t.href, 'solid')
  else if (t.href) main = button(t.label, t.href, 'outline')
  else
    main = `<span style="display:inline-block;border:1px solid ${C.line};border-radius:999px;padding:13px 22px;font-family:${FONT};font-size:14px;line-height:16px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${t.state === 'off' ? C.soft : C.text};">${esc(t.label)}</span>`
  const note = t.note ? `<div style="font-family:${FONT};font-size:13px;line-height:18px;color:${C.mute};padding-top:10px;">${esc(t.note)}</div>` : ''
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td valign="middle" style="padding-right:22px;">${main}</td><td valign="middle">${details}</td></tr></table>${note}`
}

function eventCard(e: MailEvent, first: boolean) {
  const img = e.image
    ? // Hintergrund und feste Höhe: bei blockierten Bildern bleibt eine ruhige dunkle Fläche mit Alt-Text
      `<tr><td style="padding:0 0 24px;"><a href="${esc(e.url)}" target="_blank" style="text-decoration:none;display:block;"><img src="${esc(e.image.src)}" width="${e.image.width}" height="${e.image.height}" alt="${esc(e.image.alt)}" class="full" style="display:block;width:100%;max-width:${e.image.width}px;height:auto;border:0;border-radius:6px;background:#141414;color:${C.mute};font-family:${FONT};font-size:14px;line-height:20px;text-align:center;"></a></td></tr>`
    : ''
  const meta = [e.venue, e.lineup].filter(Boolean)
  return `<tr><td class="px" style="padding:${first ? '8px' : '40px'} 32px 40px;border-top:1px solid ${C.line};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
<tr><td style="padding:24px 0 18px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td valign="middle" style="font-family:${FONT};font-size:13px;line-height:18px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${C.ink};">${esc(e.date)}</td>
${e.label ? `<td valign="middle" align="right">${pill(e.label)}</td>` : ''}
</tr></table></td></tr>
${img}
<tr><td class="ev-title" style="font-family:${FONT};font-size:30px;line-height:34px;font-weight:700;letter-spacing:-.01em;color:${C.ink};padding:0 0 ${e.subtitle ? '6px' : '12px'};"><a href="${esc(e.url)}" target="_blank" style="color:${C.ink};text-decoration:none;">${esc(e.title)}</a></td></tr>
${e.subtitle ? `<tr><td style="font-family:${FONT};font-size:17px;line-height:24px;color:${C.text};padding:0 0 12px;">${esc(e.subtitle)}</td></tr>` : ''}
${meta.map((m) => `<tr><td style="font-family:${FONT};font-size:15px;line-height:22px;color:${C.mute};padding:0 0 2px;">${esc(m)}</td></tr>`).join('')}
${e.excerpt ? `<tr><td style="font-family:${FONT};font-size:16px;line-height:25px;color:${C.text};padding:14px 0 0;">${esc(e.excerpt)}</td></tr>` : ''}
<tr><td style="padding:24px 0 0;">${ticketBlock(e.ticket, e.url)}</td></tr>
</table></td></tr>`
}

function header(shell: MailShell, eyebrow?: string) {
  return `<tr><td class="px" style="padding:32px 32px 28px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
<td valign="middle"><a href="${esc(shell.siteUrl)}" target="_blank" style="text-decoration:none;color:${C.ink};"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr>
<td valign="middle" style="padding-right:12px;"><img src="${esc(shell.logoUrl)}" width="36" height="36" alt="" style="display:block;border:0;width:36px;height:36px;"></td>
<td valign="middle" style="font-family:${FONT};font-size:16px;line-height:20px;font-weight:700;letter-spacing:.26em;color:${C.ink};">CONSTRUCTS</td>
</tr></table></a></td>
${eyebrow ? `<td class="hide-sm" valign="middle" align="right" style="font-family:${FONT};font-size:12px;line-height:16px;letter-spacing:.14em;text-transform:uppercase;color:${C.mute};">${esc(eyebrow)}</td>` : ''}
</tr></table></td></tr>`
}

/** Absenderzeile gemäss Vorgabe Recht: «CONSTRUCTS GmbH, Altbadstrasse 3, 8725 Ernetschwil, Schweiz · info@constructs.ch» */
const senderLine = (c: MailShell['company']) =>
  [c.name, c.street, [c.zip, c.city].filter(Boolean).join(' '), 'Schweiz'].filter(Boolean).join(', ') + (c.email ? ` · ${c.email}` : '')

/** Fusszeile: Grund des Erhalts, Abmeldelink (Newsletter), Datenschutz, Absender mit Postadresse. */
function footer(shell: MailShell, reason: string | undefined, unsubscribe: boolean) {
  const link = (href: string, label: string, color = C.text) => `<a href="${esc(href)}" target="_blank" style="color:${color};text-decoration:underline;">${esc(label)}</a>`
  const socials = shell.socials.filter((s) => safeUrl(s.url)).map((s) => link(s.url, s.label))
  const row = (html: string, pad = '0 0 12px', size = 13) => `<tr><td style="font-family:${FONT};font-size:${size}px;line-height:20px;color:${C.mute};padding:${pad};">${html}</td></tr>`
  return `<tr><td class="px" style="padding:36px 32px 48px;border-top:1px solid ${C.line};">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
${socials.length ? row(socials.join('&nbsp;&nbsp;·&nbsp;&nbsp;'), '0 0 20px') : ''}
${unsubscribe ? row(`Du willst keine Mails mehr? ${link(UNSUB, 'Hier abmelden', C.ink)}.`, '0 0 12px', 14) : ''}
${reason ? row(esc(reason)) : ''}
${row(link(shell.privacyUrl, 'Datenschutz'))}
${row(esc(senderLine(shell.company)), '0')}
</table></td></tr>`
}

function documentHtml(title: string, preheader: string, rows: string) {
  // Vorschautext + Füllzeichen, damit Mailprogramme keinen Mail-Inhalt nachschieben
  const filler = '&#8199;&#65279;&#847; '.repeat(60)
  return `<!DOCTYPE html>
<html lang="de-CH" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${esc(title)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
:root{color-scheme:dark;supported-color-schemes:dark}
body{margin:0!important;padding:0!important;width:100%!important;background:${C.bg};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}
img{-ms-interpolation-mode:bicubic}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}
u+#body a{color:inherit;text-decoration:none}
@media only screen and (max-width:620px){
.px{padding-left:20px!important;padding-right:20px!important}
.h1{font-size:34px!important;line-height:38px!important}
.ev-title{font-size:25px!important;line-height:29px!important}
.full{width:100%!important;max-width:100%!important;height:auto!important}
.hide-sm{display:none!important}
}
</style>
</head>
<body id="body" style="margin:0;padding:0;background:${C.bg};" bgcolor="${C.bg}">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.bg};opacity:0;">${esc(preheader)}${filler}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:0;">
<!--[if mso]><table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;margin:0 auto;">
${rows}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`
}

/** Pflichtsatz gemäss Vorgabe Recht (Abschnitt 6). */
const REASON_CAMPAIGN = 'Du bekommst dieses Mail, weil du dich auf constructs.ch für die Event-News angemeldet hast.'

/** Kampagne als HTML und Text (mit Platzhaltern für Abmeldelink und Anrede). */
export function renderCampaign(c: CampaignContent, shell: MailShell): { html: string; text: string } {
  const P = `font-family:${FONT};font-size:17px;line-height:27px;color:${C.text};margin:0 0 16px;`
  const hero = `<tr><td class="px" style="padding:8px 32px 36px;">
<h1 class="h1" style="margin:0 0 20px;font-family:${FONT};font-size:44px;line-height:48px;font-weight:700;letter-spacing:-.02em;color:${C.ink};">${esc(c.subject)}</h1>
${GREETING}
${c.intro ? paragraphs(c.intro, P) : ''}
</td></tr>`
  const events = c.events.map((e, i) => eventCard(e, i === 0)).join('')
  const textBlock = c.text || c.textTitle
    ? `<tr><td class="px" style="padding:40px 32px 32px;border-top:1px solid ${C.line};">
${c.textTitle ? `<h2 style="margin:0 0 16px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:${C.ink};">${esc(c.textTitle)}</h2>` : ''}
${c.text ? paragraphs(c.text, P) : ''}
</td></tr>`
    : ''
  const ctaUrl = c.cta ? safeUrl(c.cta.url) : ''
  const cta = c.cta && c.cta.label && ctaUrl
    ? `<tr><td class="px" align="left" style="padding:${textBlock ? '0' : '40px'} 32px 48px;${textBlock ? '' : `border-top:1px solid ${C.line};`}">${button(c.cta.label, ctaUrl)}</td></tr>`
    : ''
  const html = documentHtml(c.subject, c.preheader || '', header(shell, c.eyebrow) + hero + events + textBlock + cta + footer(shell, REASON_CAMPAIGN, true))

  // Textversion
  const line = '—'.repeat(24)
  const t: string[] = [c.subject.toUpperCase(), '', GREETING]
  if (c.intro) t.push(textParas(c.intro), '')
  for (const e of c.events) {
    t.push(line, `${e.date}${e.label ? `  ·  ${e.label}` : ''}`, e.title.toUpperCase())
    if (e.subtitle) t.push(e.subtitle)
    if (e.venue) t.push(e.venue)
    if (e.lineup) t.push(e.lineup)
    if (e.excerpt) t.push('', e.excerpt)
    t.push('', e.ticket.href ? `${e.ticket.label}: ${e.ticket.href}` : e.ticket.label)
    if (e.ticket.note) t.push(e.ticket.note)
    t.push(`Details: ${e.url}`, '')
  }
  if (c.textTitle || c.text) {
    t.push(line)
    if (c.textTitle) t.push(c.textTitle.toUpperCase())
    if (c.text) t.push(textParas(c.text))
    t.push('')
  }
  if (c.cta && c.cta.label && ctaUrl) t.push(`${c.cta.label}: ${ctaUrl}`, '')
  t.push(...textFooter(shell, REASON_CAMPAIGN, true))
  return { html, text: t.join('\n').replace(/\n{3,}/g, '\n\n') }
}

function textFooter(shell: MailShell, reason: string | undefined, unsubscribe: boolean) {
  return [
    '—'.repeat(24),
    ...(unsubscribe ? [`Du willst keine Mails mehr? Hier abmelden: ${UNSUB}`] : []),
    ...(reason ? [reason] : []),
    `Datenschutz: ${shell.privacyUrl}`,
    senderLine(shell.company),
  ]
}

/** Platzhalter pro Empfänger ersetzen. */
export function personalize(s: { html: string; text: string }, opts: { unsubscribeUrl: string; firstName?: string | null }) {
  const name = (opts.firstName || '').trim()
  const greetHtml = name ? `<p style="font-family:${FONT};font-size:17px;line-height:27px;color:${C.text};margin:0 0 16px;">Hi ${esc(name)}</p>` : ''
  return {
    html: s.html.split(UNSUB).join(esc(opts.unsubscribeUrl)).split(GREETING).join(greetHtml),
    text: s.text.split(UNSUB).join(opts.unsubscribeUrl).split(GREETING + '\n').join(name ? `Hi ${name}\n\n` : '').split(GREETING).join(''),
  }
}

/** Kurze System-Mails (Willkommensmail nach der Anmeldung) im selben Design. */
export function renderNotice(
  opts: { subject: string; preheader: string; title: string; paragraphs: string[]; button?: { label: string; url: string }; after?: string[]; htmlOnly?: string[]; reason?: string; unsubscribe?: boolean },
  shell: MailShell,
): { html: string; text: string } {
  const P = `font-family:${FONT};font-size:17px;line-height:27px;color:${C.text};margin:0 0 16px;`
  const S = `font-family:${FONT};font-size:14px;line-height:22px;color:${C.mute};margin:0 0 12px;`
  const body = `<tr><td class="px" style="padding:8px 32px 44px;">
<h1 class="h1" style="margin:0 0 20px;font-family:${FONT};font-size:40px;line-height:44px;font-weight:700;letter-spacing:-.02em;color:${C.ink};">${esc(opts.title)}</h1>
${opts.paragraphs.map((p) => `<p style="${P}">${esc(p)}</p>`).join('')}
${opts.button ? `<div style="padding:12px 0 28px;">${button(opts.button.label, opts.button.url)}</div>` : ''}
${(opts.after || []).map((p) => `<p style="${S}">${esc(p)}</p>`).join('')}
${(opts.htmlOnly || []).map((p) => `<p style="${S}">${p}</p>`).join('')}
</td></tr>`
  const html = documentHtml(opts.subject, opts.preheader, header(shell) + body + footer(shell, opts.reason, !!opts.unsubscribe))
  const text = [
    opts.title.toUpperCase(),
    '',
    ...opts.paragraphs.flatMap((p) => [p, '']),
    ...(opts.button ? [`${opts.button.label}:`, opts.button.url, ''] : []),
    ...(opts.after || []).flatMap((p) => [p, '']),
    ...textFooter(shell, opts.reason, !!opts.unsubscribe),
  ].join('\n')
  return { html, text }
}
