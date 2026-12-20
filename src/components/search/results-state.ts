import { t } from '@/lib/dictionary'
import type { SearchHit, SearchPage } from '@/lib/search'

import { layoutSearchOptions } from './search-options'

type SearchPhase = 'hint' | 'loading' | 'results' | 'empty' | 'error'

// The Ergebnisse region's own fields (Figma T18 · Suche): always one phase,
// one set of hits and one active option, so one state change moves them
// together instead of risking a torn update across five separate setters.
interface ResultsState {
	phase: SearchPhase
	hits: readonly SearchHit[]
	total: number
	hasMore: boolean
	activeIndex: number
}

const HINT_STATE: ResultsState = {
	phase: 'hint',
	hits: [],
	total: 0,
	hasMore: false,
	activeIndex: -1,
}

// Mehr anzeigen: the next page joins the list and its first result becomes
// the active option, so the arrow keys and Enter carry on from there.
function appendPage(state: ResultsState, page: SearchPage): ResultsState {
	return {
		...state,
		hits: [...state.hits, ...page.hits],
		hasMore: page.hasMore,
		activeIndex: layoutSearchOptions(state.hits).urls.length,
	}
}

// What the polite live region announces. Empty while loading: "Suche läuft …"
// is shown but never announced (Figma T18 · Suche).
function announcedStatus(state: ResultsState, query: string): string {
	switch (state.phase) {
		case 'hint':
			return t('search.status.minLength')
		case 'loading':
			return ''
		case 'error':
			return t('search.status.error')
		case 'empty':
		case 'results':
			return state.total === 0
				? t('search.status.noResults', { query })
				: t('search.status.results', { count: state.total, query })
	}
}

export { announcedStatus, appendPage, HINT_STATE, type ResultsState, type SearchPhase }
