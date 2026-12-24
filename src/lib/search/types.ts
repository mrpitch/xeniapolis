// The shape every caller of `search()` sees (ADR-0006): Pagefind's own result
// and fragment types stay inside pagefind-client.ts.
export interface SearchSubResult {
	title: string
	url: string
	excerpt: string
}

export interface SearchHit {
	id: string
	// The chapter that matches best, or the top of the page.
	url: string
	title: string
	// `type`, `place` and `teil` come from the page's metadata, `strang` and `werk`
	// from its filters (search-index.md). A page without a type has no Badge.
	type: string | undefined
	// The Strang's tagline; absent for a shared page such as the Impressum.
	strang: string | undefined
	// The Viertel's title; absent for a page that belongs to no place.
	place: string | undefined
	// The title of the Werk a page of the Atelier belongs to.
	werk: string | undefined
	// The number or role of a Teil; absent for a Werk's only one.
	teil: string | undefined
	excerpt: string
	subResults: readonly SearchSubResult[]
}

export interface SearchPage {
	hits: readonly SearchHit[]
	hasMore: boolean
}

export interface SearchOptions {
	// Only pages of this Werk, by its German title: the value of the index's `werk`
	// filter (search-index.md). Without it a search covers both Stränge.
	werk?: string
}

export interface SearchResponse extends SearchPage {
	query: string
	total: number
	loadMore: () => Promise<SearchPage>
}
