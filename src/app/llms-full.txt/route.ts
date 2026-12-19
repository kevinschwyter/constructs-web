import { buildLlms, textResponse } from '../llms.txt/content'

export const revalidate = 3600

/** GEO: ausführliche Fassung von llms.txt mit allen Events, Archiv, Projekten, Team und FAQ. */
export async function GET() {
  return textResponse(await buildLlms(true))
}
