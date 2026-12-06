import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'

/** Nach jeder Änderung im OS die Webseite sofort neu ausliefern (ISR). */
async function revalidateAll() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    /* ausserhalb von Next (z. B. Seed-Skript) nichts tun */
  }
}
export const revalidateAfterChange: CollectionAfterChangeHook = async ({ doc }) => {
  await revalidateAll()
  return doc
}
export const revalidateAfterDelete: CollectionAfterDeleteHook = async ({ doc }) => {
  await revalidateAll()
  return doc
}
export const revalidateGlobal: GlobalAfterChangeHook = async ({ doc }) => {
  await revalidateAll()
  return doc
}
