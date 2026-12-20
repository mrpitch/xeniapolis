// The shape every caller of `search()` sees (ADR-0006): Pagefind's own result
// and fragment types stay inside pagefind-client.ts.
export interface SearchSubResult {
	title: string
	url: string
	excerpt: string
}

export interface SearchHit {
	id: string
	url: string
	title: string
	// Both come from the page's `data-pagefind-meta`; a page without one has none.
	type: string | undefined
	// The Viertel's title; absent for a page that belongs to no place.
	place: string | undefined
	excerpt: string
	subResults: readonly SearchSubResult[]
}

export interface SearchPage {
	hits: readonly SearchHit[]
	hasMore: boolean
}

export interface SearchResponse extends SearchPage {
	query: string
	total: number
	loadMore: () => Promise<SearchPage>
}
