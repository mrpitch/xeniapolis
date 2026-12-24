import { useEffect, useRef, useState } from 'react'

import { appendPage, HINT_STATE, type ResultsState } from '@/components/search/results-state'
import { layoutSearchOptions } from '@/components/search/search-options'
import { preloadSearch, search, type SearchOptions, type SearchPage } from '@/lib/search'

// Figma T18 · Suche · Entscheidung und Verhalten: "the search starts at 2
// letters, 150 ms after the last key".
const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 150

interface Search {
	readonly query: string
	readonly results: ResultsState
	readonly setQuery: (query: string) => void
	readonly moveActive: (step: 1 | -1) => void
	readonly loadMore: () => Promise<void>
	// Fetches Pagefind ahead of the first query, once.
	readonly preload: () => void
}

// A search as the reader types: the query and its results, for the Suche dialog and
// the field in the tree of the Leseseite. An answer that comes after the query has
// changed is dropped.
function useSearch({ werk }: SearchOptions = {}): Search {
	const requestIdRef = useRef(0)
	const loadMoreRef = useRef<(() => Promise<SearchPage>) | null>(null)
	const preloadedRef = useRef(false)
	const [query, setQuery] = useState('')
	const [results, setResults] = useState<ResultsState>(HINT_STATE)

	useEffect(() => {
		function resetToHint() {
			requestIdRef.current += 1
			setResults(HINT_STATE)
		}

		function startLoading() {
			requestIdRef.current += 1
			setResults((previous) => ({ ...previous, phase: 'loading' }))
			return requestIdRef.current
		}

		if (query.trim().length < MIN_QUERY_LENGTH) {
			resetToHint()
			return
		}

		const requestId = startLoading()

		const timer = setTimeout(() => {
			void search(query, { werk }).then(
				(response) => {
					if (requestIdRef.current !== requestId) return
					loadMoreRef.current = response.loadMore
					setResults({
						phase: response.total === 0 ? 'empty' : 'results',
						hits: response.hits,
						total: response.total,
						hasMore: response.hasMore,
						activeIndex: response.hits.length > 0 ? 0 : -1,
					})
				},
				() => {
					if (requestIdRef.current !== requestId) return
					setResults((previous) => ({ ...previous, phase: 'error' }))
				},
			)
		}, DEBOUNCE_MS)

		return () => clearTimeout(timer)
	}, [query, werk])

	function moveActive(step: 1 | -1) {
		setResults((previous) => {
			const last = layoutSearchOptions(previous.hits).urls.length - 1
			return {
				...previous,
				activeIndex: Math.max(-1, Math.min(previous.activeIndex + step, last)),
			}
		})
	}

	async function loadMore() {
		const requestId = requestIdRef.current
		const nextPage = loadMoreRef.current
		if (!nextPage) return
		// One page at a time: a double click would load the same one twice.
		loadMoreRef.current = null
		try {
			const page = await nextPage()
			if (requestIdRef.current !== requestId) return
			setResults((previous) => appendPage(previous, page))
		} finally {
			if (requestIdRef.current === requestId) loadMoreRef.current = nextPage
		}
	}

	function preload() {
		if (preloadedRef.current) return
		preloadedRef.current = true
		void preloadSearch()
	}

	return { query, results, setQuery, moveActive, loadMore, preload }
}

export { useSearch }
