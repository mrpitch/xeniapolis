import type { SearchHit } from '@/lib/search'

// The listbox's options in DOM order: every result, then its own heading
// hits (Figma T18 · Suche · Entscheidung und Verhalten: "Every result and
// every heading hit is an option"). Shared so the keyboard handler's index
// math and the rendered `id`s agree without passing a precomputed list
// through props.
function flattenSearchOptions(hits: readonly SearchHit[]): readonly { url: string }[] {
	return hits.flatMap((hit) => [{ url: hit.url }, ...hit.subResults.map(({ url }) => ({ url }))])
}

function searchOptionDomId(index: number): string {
	return `search-option-${index}`
}

// Each hit's own option index into `flattenSearchOptions`'s flat list, so a
// render pass can place every hit and its heading hits without reassigning
// a running counter across the `.map()` that renders them.
function hitStartIndices(hits: readonly SearchHit[]): readonly number[] {
	let next = 0
	return hits.map((hit) => {
		const start = next
		next += 1 + hit.subResults.length
		return start
	})
}

export { flattenSearchOptions, hitStartIndices, searchOptionDomId }
