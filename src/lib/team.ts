import type { Team } from '../payload-types'

/** Gruppenbild statt Einzelperson: Haken im OS; die alte Rolle «Gruppenbild» gilt weiter als Rückfall. */
export const isGroupPhoto = (t: Pick<Team, 'isGroupPhoto' | 'role'>) => Boolean(t.isGroupPhoto) || t.role === 'Gruppenbild'
