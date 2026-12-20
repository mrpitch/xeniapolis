// PROTOTYPE (issue #272, throwaway): term handling shared by index build and browser.
import { stemmer } from '@orama/stemmers/german'

// Fold after stemming: ß->ss, strip umlauts and any combining marks.
function fold(term: string): string {
	return term
		.replace(/ß/g, 'ss')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
}

export function processTerm(term: string): string | null {
	const lower = term.toLowerCase()
	if (lower.length < 2) return null
	return fold(stemmer(lower))
}

export const MINI_OPTIONS = {
	fields: ['title', 'description', 'text'],
	storeFields: ['title', 'url', 'kind'],
	processTerm,
	searchOptions: {
		boost: { title: 3, description: 1.5 },
		prefix: true,
		fuzzy: 0.2,
		combineWith: 'AND',
		processTerm,
	},
}
