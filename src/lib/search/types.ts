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
	type: string
	// The Viertel's title, empty for a page that belongs to no place.
	place: string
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
