import { redirectTo } from '../../../../../lib/redirect'

/**
 * Alte Bestätigungslinks aus der Zeit mit Double-Opt-in (bis 21.12.2026). Es gibt keine Bestätigung mehr:
 * statt einer 404-Seite auf die Newsletter-Seite weiterleiten (GET aus alten Mails, POST vom alten Knopf).
 */
const toNewsletter = () => redirectTo('/newsletter', 303)
export const GET = toNewsletter
export const POST = toNewsletter
