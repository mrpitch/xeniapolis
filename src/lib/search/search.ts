import {
	loadPagefind,
	type PagefindResultData,
	type PagefindResultRef,
	type PagefindSearchResponse,
} from './pagefind-client'
import { parsePagefindMeta } from './pagefind-meta'
import { rewriteQuery } from './rewrite-query'
import type { SearchHit, SearchPage, SearchResponse, SearchSubResult } from './types'

// Figma T18 · Suche · Treffer: "5 per page, Mehr anzeigen".
const PAGE_SIZE = 5

// Pagefind's `url` is the exported file path (`/wissensstadt/bibliothek/seite.html`,
// `/wissensstadt/bibliothek/seite.html#anchor`); the site's own routes have no `.html`.
function toSiteUrl(pagefindUrl: string): string {
	return pagefindUrl.replace(/\.html(?=#|$)/, '')
}

function toSubResult(raw: PagefindResultData['sub_results'][number]): SearchSubResult {
	return { title: raw.title, url: toSiteUrl(raw.url), excerpt: raw.excerpt }
}

function toHit(id: string, data: PagefindResultData): SearchHit {
	const { type, place } = parsePagefindMeta(data.meta.type, data.meta.place)
	return {
		id,
		url: toSiteUrl(data.url),
		title: data.meta.title ?? '',
		type,
		place,
		excerpt: data.excerpt,
		subResults: data.sub_results.map(toSubResult),
	}
}

// De-duplicates by id, keeping each hit's first occurrence: the rewritten
// query it came from (`queries`' order, original query first) decides whose
// excerpt wins when more than one query matches the same page.
function mergeResults(resultSets: readonly PagefindSearchResponse[]): readonly PagefindResultRef[] {
	const seen = new Set<string>()
	const merged: PagefindResultRef[] = []
	for (const { results } of resultSets) {
		for (const ref of results) {
			if (seen.has(ref.id)) continue
			seen.add(ref.id)
			merged.push(ref)
		}
	}
	return merged
}

async function resolvePage(
	refs: readonly PagefindResultRef[],
	offset: number,
): Promise<SearchPage> {
	const slice = refs.slice(offset, offset + PAGE_SIZE)
	const hits = await Promise.all(slice.map(async (ref) => toHit(ref.id, await ref.data())))
	return { hits, hasMore: offset + slice.length < refs.length }
}

// The one function every caller uses to query the index (ADR-0006). The
// query-rewrite layer (#283) lives here: `rewriteQuery` expands the typed
// query to its vocabulary variants, every variant goes to Pagefind, and the
// results merge back into one list the UI never sees as separate queries.
// A query that still has no results after every variant is logged to the
// console in dev builds, so the vocabulary can be calibrated on real misses
// — never in production, where nobody reads it. Pages come 5 at a time:
// `loadMore` resolves the next slice of the same result set Pagefind already
// returned, not a new query — the ids are already known, only their
// fragments (`.data()`) still have to load.
export async function search(query: string): Promise<SearchResponse> {
	const pagefind = await loadPagefind()
	const queries = rewriteQuery(query)
	const resultSets = await Promise.all(queries.map((q) => pagefind.search(q)))
	const results = mergeResults(resultSets)
	if (results.length === 0 && process.env.NODE_ENV === 'development') {
		console.log(`search: no results for "${query}" (tried: ${queries.join(', ')})`)
	}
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
