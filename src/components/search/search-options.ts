import type { SearchHit } from '@/lib/search'

// The listbox's options in DOM order: every result, then its own heading
// hits (Figma T18 · Suche · Entscheidung und Verhalten: "Every result and
// every heading hit is an option"). One pass yields both the flat url list
// the keyboard handler indexes into and each hit's own start index, so the
// rendered `id`s and the key handling can never disagree.
interface SearchOptionLayout {
	urls: readonly string[]
	hitStarts: readonly number[]
}

function layoutSearchOptions(hits: readonly SearchHit[]): SearchOptionLayout {
	const urls: string[] = []
	const hitStarts: number[] = []
	for (const hit of hits) {
		hitStarts.push(urls.length)
		urls.push(hit.url, ...hit.subResults.map(({ url }) => url))
	}
	return { urls, hitStarts }
}

function searchOptionDomId(index: number): string {
	return `search-option-${index}`
}

export { layoutSearchOptions, searchOptionDomId, type SearchOptionLayout }
