import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HINT_STATE, type ResultsState } from '@/components/search/results-state'
import type { SearchHit } from '@/lib/search'

import { WerkTreffer } from './werk-treffer'

const hit: SearchHit = {
	id: '1',
	url: '/werk/dach#first',
	title: 'Das Dach',
	type: 'Teil',
	strang: 'Ein Strang',
	place: undefined,
	werk: 'Ein Werk',
	teil: 'Teil II',
	excerpt: 'Ein <mark>Vogel</mark>.',
	subResults: [
		{ title: 'Das Dach', url: '/werk/dach', excerpt: '' },
		{ title: 'Der First', url: '/werk/dach#first', excerpt: '' },
		{ title: 'Die Rinne', url: '/werk/dach#rinne', excerpt: '' },
	],
}

function handleHitOpen() {}

function handleLoadMore() {
	return Promise.resolve()
}

function render(results: Partial<ResultsState>) {
	return renderToStaticMarkup(
		<WerkTreffer
			results={{ ...HINT_STATE, ...results }}
			onLoadMore={handleLoadMore}
			onHitOpen={handleHitOpen}
		/>,
	)
}

function hrefs(html: string) {
	return [...html.matchAll(/href="([^"]*)"/g)].map(([, href]) => href)
}

describe('WerkTreffer', () => {
	it('names the Teil, its best chapter and the text found there', () => {
		const html = render({ phase: 'results', hits: [hit], total: 1 })

		for (const text of ['>Teil II<', '>Das Dach<', '>Der First<', '<mark>Vogel</mark>']) {
			expect(html).toContain(text)
		}
	})

	it('links every matching chapter once', () => {
		const html = render({ phase: 'results', hits: [hit], total: 1 })

		expect(hrefs(html)).toEqual(['/werk/dach#first', '/werk/dach#rinne'])
	})

	it('folds the further chapters of a long hit away', () => {
		function renderWith(count: number) {
			const subResults = Array.from({ length: count }, (_, index) => ({
				title: `Ort ${index + 1}`,
				url: `/werk/dach#ort-${index + 1}`,
				excerpt: '',
			}))
			return render({
				phase: 'results',
				hits: [{ ...hit, url: '/werk/dach', subResults }],
				total: 1,
			})
		}

		const [shown, folded] = renderWith(9).split('<details')
		expect(hrefs(shown)).toHaveLength(6)
		expect(folded).toContain('4 weitere Überschriften')
		expect(folded).toMatch(/<summary[^>]*>.*<svg.*<\/summary>/)
		expect(hrefs(folded)).toEqual([6, 7, 8, 9].map((n) => `/werk/dach#ort-${n}`))
		expect(renderWith(6)).not.toContain('<details')
	})

	it('says that a chapter has only a number', () => {
		const subResults = [
			{ title: '1.2', url: '/werk/dach#first', excerpt: '' },
			{ title: '1.3', url: '/werk/dach#rinne', excerpt: '' },
		]
		const html = render({ phase: 'results', hits: [{ ...hit, subResults }], total: 1 })

		expect(html).toContain('>1.2 Ohne Titel<')
		expect(html).toContain('>1.3 Ohne Titel<')
	})

	it('names the type of a page that is no numbered Teil', () => {
		const html = render({
			phase: 'results',
			hits: [{ ...hit, url: '/werk', type: 'Werk', teil: undefined, subResults: [] }],
			total: 1,
		})

		expect(html).toContain('>Werk<')
	})

	it('offers more hits only when there are more', () => {
		expect(render({ phase: 'results', hits: [hit], total: 1 })).not.toContain('Mehr anzeigen')
		const html = render({ phase: 'results', hits: [hit], total: 6, hasMore: true })
		expect(html).toContain('Mehr anzeigen')
		expect(html).toContain('1 von 6 angezeigt')
	})

	// The spelling of 1996 is that of the Wissensstadt, so only the header search names it.
	it('gives a hint on the spelling when nothing is found, without that of 1996', () => {
		const html = render({ phase: 'empty' })

		expect(html).toContain('eine andere Schreibweise.')
		expect(html).not.toContain('1996')
	})

	it('shows no old hits after an error', () => {
		expect(hrefs(render({ phase: 'error', hits: [hit] }))).toEqual([])
	})
})
