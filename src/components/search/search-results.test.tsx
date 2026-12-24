import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SearchHit } from '@/lib/search'

import { HINT_STATE, type ResultsState } from './results-state'
import { type SearchFallbackLinks, SearchResults } from './search-results'

const links: SearchFallbackLinks = {
	bibliothek: '/wissensstadt/bibliothek',
	stadtplan: '/wissensstadt/stadt',
}

function hit(id: string): SearchHit {
	return {
		id,
		url: `/${id}`,
		title: `Titel ${id}`,
		type: 'Seite',
		strang: undefined,
		place: undefined,
		werk: undefined,
		teil: undefined,
		excerpt: '',
		subResults: [],
	}
}

function handleExampleSelect() {}

async function handleLoadMore() {}

function render(state: Partial<ResultsState>, fallbackLinks = links) {
	return renderToStaticMarkup(
		<SearchResults
			id="listbox"
			results={{ ...HINT_STATE, ...state }}
			fallbackLinks={fallbackLinks}
			onExampleSelect={handleExampleSelect}
			onLoadMore={handleLoadMore}
		/>,
	)
}

describe('SearchResults', () => {
	it('always renders the region under the id aria-controls points at', () => {
		expect(render({})).toContain('id="listbox"')
	})

	it('is a listbox only while it holds options, since a listbox may own nothing else (issue #282)', () => {
		expect(render({})).not.toContain('role="listbox"')
		expect(render({ phase: 'empty' })).not.toContain('role="listbox"')
		expect(render({ phase: 'results', hits: [hit('a')], total: 1, hasMore: false })).toContain(
			'role="listbox"',
		)
	})

	it('names the listbox (issue #282)', () => {
		const html = render({ phase: 'results', hits: [hit('a')], total: 1, hasMore: false })

		expect(html).toContain('aria-label="Suchergebnisse"')
	})

	it('keeps result rows out of the tab order, so arrow keys stay in charge (issue #282)', () => {
		const html = render({ phase: 'results', hits: [hit('a')], total: 1, hasMore: false })

		expect(html).toContain('tabindex="-1"')
	})

	it('names the spelling of 1996 when nothing is found', () => {
		expect(render({ phase: 'empty' })).toContain('in der Schreibweise von 1996')
	})

	it('offers example queries in the hint phase', () => {
		expect(render({})).toContain('data-example="Netzwerk"')
	})

	it('hides the loading skeleton from assistive technology', () => {
		const html = render({ phase: 'loading' })

		expect(html).toContain('aria-hidden="true"')
		expect(html).toContain('motion-safe:animate-pulse')
	})

	it('lists the hits and the shown/total count with Mehr anzeigen', () => {
		const html = render({ phase: 'results', hits: [hit('a'), hit('b')], total: 7, hasMore: true })

		expect(html).toContain('Titel a')
		expect(html).toContain('2 von 7 angezeigt')
		expect(html).toContain('Mehr anzeigen')
	})

	it('omits Mehr anzeigen once everything is shown', () => {
		const html = render({ phase: 'results', hits: [hit('a')], total: 1, hasMore: false })

		expect(html).not.toContain('Mehr anzeigen')
	})

	it('links to Bibliothek and Stadtplan when nothing was found', () => {
		const html = render({ phase: 'empty' })

		expect(html).toContain('href="/wissensstadt/bibliothek"')
		expect(html).toContain('href="/wissensstadt/stadt"')
	})

	it('omits a fallback action whose Seite is missing', () => {
		const html = render(
			{ phase: 'empty' },
			{ bibliothek: undefined, stadtplan: '/wissensstadt/stadt' },
		)

		expect(html).not.toContain('Zur Bibliothek')
		expect(html).toContain('Zum Stadtplan')
	})
})
