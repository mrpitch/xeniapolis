import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { SearchHit } from '@/lib/search'

import { SearchResultItem } from './search-result-item'

const hit: SearchHit = {
	id: '1',
	url: '/ziel',
	title: 'Der große Basar',
	type: 'Aufsatz',
	strang: 'Städte des Wissens',
	place: 'Märkte',
	werk: undefined,
	teil: undefined,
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

	it('says that a chapter of a Werk has only a number', () => {
		const subResults = [{ title: '1.2', url: '/ziel#1-2', excerpt: '' }]

		expect(render({ werk: 'Das Haus am Hang', subResults })).toContain('1.2 Ohne Titel')
		expect(render({ subResults })).not.toContain('Ohne Titel')
	})

	it('names the Strang before the place', () => {
		expect(render()).toContain('>Städte des Wissens · Märkte<')
	})

	it('names Strang, Werk and Teil of a hit in the Atelier', () => {
		const html = render({
			strang: 'Atelier für Innovationen',
			place: undefined,
			werk: 'Das Haus am Hang',
			teil: 'Teil II',
		})

		expect(html).toContain('>Atelier für Innovationen · Das Haus am Hang · Teil II<')
	})

	it('shows neither Badge nor meta line without a type and an origin', () => {
		const html = render({ type: undefined, strang: undefined, place: undefined })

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
