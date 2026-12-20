import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SearchHit } from '@/lib/search'

import { SearchResultItem } from './search-result-item'

const hit: SearchHit = {
	id: '1',
	url: '/ziel',
	title: 'Der große Basar',
	type: 'Aufsatz',
	place: 'Märkte',
	excerpt: 'Ein <mark>Treffer</mark>.',
	subResults: [{ title: 'Handel', url: '/ziel#handel', excerpt: 'Der <mark>Handel</mark>' }],
}

function render(overrides: Partial<SearchHit> = {}, activeSubResultIndex = -1) {
	return renderToStaticMarkup(
		<SearchResultItem
			hit={{ ...hit, ...overrides }}
			hitDomId="search-option-0"
			hitActive={false}
			subResultDomIds={['search-option-1']}
			activeSubResultIndex={activeSubResultIndex}
		/>,
	)
}

describe('SearchResultItem', () => {
	it('shows the type Badge, the place and the title', () => {
		const html = render()

		expect(html).toContain('Aufsatz')
		expect(html).toContain('Märkte')
		expect(html).toContain('Der große Basar')
	})

	it('leaves the place out for a page without one', () => {
		expect(render({ place: undefined })).not.toContain('Märkte')
	})

	it('shows neither Badge nor meta line without a type and a place', () => {
		const html = render({ type: undefined, place: undefined })

		expect(html).not.toContain('font-mono')
		expect(html).not.toContain('Aufsatz')
	})

	it('renders each heading hit as its own option with the dictionary glue text', () => {
		const html = render({}, 0)

		expect(html).toContain('id="search-option-1"')
		expect(html).toContain('# Handel')
		expect(html).toContain('aria-selected="true"')
	})
})
