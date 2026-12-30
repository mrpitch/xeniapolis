import type { GruppenEintrag, Schaubild, SchaubildLage } from './types'

function lageOf(schaubild: Schaubild, current: Schaubild): SchaubildLage {
	if (schaubild.id === current.id) return 'aktuell'
	if (current.enthaelt.includes(schaubild.id)) return 'liegtDarin'
	return schaubild.enthaelt.includes(current.id) ? 'enthaelt' : 'daneben'
}

// The group of a Schaubild (issue #366): every deck it lies in with what lies in that one, then
// what lies in it itself. So a deck and its slides see the same group in the same order. A slide
// embedded in several decks sees them all, and numbers can differ between their pages. `schaubilder` are the ones a graph shows.
// Empty for a Schaubild that neither contains one nor lies in one.
export function gruppeOf(id: string, schaubilder: readonly Schaubild[]): GruppenEintrag[] {
	const byId = new Map(schaubilder.map((schaubild) => [schaubild.id, schaubild]))
	const current = byId.get(id)
	if (!current) return []

	const decks = [...schaubilder.filter(({ enthaelt }) => enthaelt.includes(id)), current]
	const ids = new Set(decks.flatMap((deck) => [deck.id, ...deck.enthaelt]))
	if (ids.size === 1) return []
	return [...ids]
		.flatMap((memberId) => byId.get(memberId) ?? [])
		.map((schaubild, index) => ({
			nummer: index + 1,
			lage: lageOf(schaubild, current),
			schaubild,
		}))
}
