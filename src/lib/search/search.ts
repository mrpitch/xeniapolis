import { loadPagefind, type PagefindResultData, type PagefindResultRef } from './pagefind-client'
import type { SearchHit, SearchPage, SearchResponse, SearchSubResult } from './types'

// Figma T18 · Suche · Treffer: "5 per page, Mehr anzeigen".
const PAGE_SIZE = 5

// Pagefind's `url` is the exported file path (`/bibliothek/seite.html`,
// `/bibliothek/seite.html#anchor`); the site's own routes have no `.html`.
function toSiteUrl(pagefindUrl: string): string {
	return pagefindUrl.replace(/\.html(?=#|$)/, '')
}

function toSubResult(raw: PagefindResultData['sub_results'][number]): SearchSubResult {
	return { title: raw.title, url: toSiteUrl(raw.url), excerpt: raw.excerpt }
}

function toHit(id: string, data: PagefindResultData): SearchHit {
	return {
		id,
		url: toSiteUrl(data.url),
		title: data.meta.title ?? '',
		type: data.meta.type ?? '',
		place: data.meta.place ?? '',
		excerpt: data.excerpt,
		subResults: data.sub_results.map(toSubResult),
	}
}

async function resolvePage(
	refs: readonly PagefindResultRef[],
	offset: number,
): Promise<SearchPage> {
	const slice = refs.slice(offset, offset + PAGE_SIZE)
	const hits = await Promise.all(slice.map(async (ref) => toHit(ref.id, await ref.data())))
	return { hits, hasMore: offset + slice.length < refs.length }
}

// The one function every caller uses to query the index (ADR-0006), so a
// query-rewrite layer can slot in here later without the UI changing. Pages
// come 5 at a time: `loadMore` resolves the next slice of the same result
// set Pagefind already returned, not a new query — the ids are already
// known, only their fragments (`.data()`) still have to load.
export async function search(query: string): Promise<SearchResponse> {
	const pagefind = await loadPagefind()
	const { results } = await pagefind.search(query)
	let loaded = 0

	async function nextPage(): Promise<SearchPage> {
		const page = await resolvePage(results, loaded)
		loaded += page.hits.length
		return page
	}

	const first = await nextPage()
	return { query, total: results.length, ...first, loadMore: nextPage }
}

// Starts fetching Pagefind's own chunks ahead of the first query (ADR-0006:
// "Pagefind loads on first open") without running a search.
export async function preloadSearch(): Promise<void> {
	const pagefind = await loadPagefind()
	await pagefind.preload('')
}
