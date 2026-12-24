import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HINT_STATE, type ResultsState } from '@/components/search/results-state'

import { WerkSuchfeld } from './werk-suchfeld'

function handleChange() {}

function render(query: string, results: Partial<ResultsState> = {}) {
	return renderToStaticMarkup(
		<WerkSuchfeld
			werkTitle="Ein Werk"
			query={query}
			results={{ ...HINT_STATE, ...results }}
			inputRef={null}
			onQueryClear={handleChange}
			onQueryChange={handleChange}
			onSearchStart={handleChange}
		/>,
	)
}

// Typing and keys: e2e/fixture-build/werk-suche.spec.ts.
describe('WerkSuchfeld', () => {
	it('names the Werk it searches and says nothing before the first letter', () => {
		const html = render('')

		expect(html).toContain('aria-label="Suchen in „Ein Werk“"')
		expect(html).toContain('placeholder="Suchen"')
		expect(html).toMatch(/<span role="status"[^>]*><\/span>/)
		expect(html).not.toContain('aria-label="Suche leeren"')
	})

	it('announces the number of hits', () => {
		const html = render('Wind', { phase: 'results', total: 3 })

		expect(html).toMatch(/<span role="status"[^>]*>3 Treffer für „Wind“</)
		expect(html).toContain('aria-label="Suche leeren"')
	})

	it('shows that a search runs without announcing it', () => {
		expect(render('Wind', { phase: 'loading' })).toMatch(
			/<span role="status"[^>]*><\/span><span aria-hidden="true"[^>]*>Suche läuft …</,
		)
	})

	it('says that the search needs JavaScript', () => {
		expect(render('')).toMatch(/<noscript>.*Die Suche benötigt JavaScript\..*<\/noscript>/)
	})
})
