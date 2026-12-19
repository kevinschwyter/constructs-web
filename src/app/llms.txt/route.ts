import { buildLlms, textResponse } from './content'

export const revalidate = 3600

/** GEO: kompakte, maschinenlesbare Zusammenfassung für KI-Assistenten (llmstxt.org). */
export async function GET() {
  return textResponse(await buildLlms(false))
}
