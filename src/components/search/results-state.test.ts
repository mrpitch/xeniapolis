import { describe, expect, it } from 'vitest'

import type { SearchHit } from '@/lib/search'

import { announcedStatus, appendPage, HINT_STATE, type ResultsState } from './results-state'

function hit(id: string, subResultCount = 0): SearchHit {
	return {
		id,
		url: `/${id}`,
		title: id,
		type: 'Aufsatz',
		strang: undefined,
		place: undefined,
		werk: undefined,
		teil: undefined,
		excerpt: '',
		subResults: Array.from({ length: subResultCount }, (_, i) => ({
			title: `h${i}`,
			url: `/${id}#h${i}`,
			excerpt: '',
		})),
	}
}

const results: ResultsState = {
	phase: 'results',
	hits: [hit('a', 2), hit('b')],
	total: 7,
	hasMore: true,
	activeIndex: 1,
}

describe('appendPage', () => {
	it('adds the page and activates its first result', () => {
		const next = appendPage(results, { hits: [hit('c')], hasMore: false })

		expect(next.hits.map((h) => h.id)).toEqual(['a', 'b', 'c'])
		expect(next.hasMore).toBe(false)
		// a, a#h0, a#h1, b → the new result is option 4.
		expect(next.activeIndex).toBe(4)
	})
})

describe('announcedStatus', () => {
	it('announces nothing while loading', () => {
		expect(announcedStatus({ ...results, phase: 'loading' }, 'basar')).toBe('')
	})

	it('announces the minimum length for the hint', () => {
		expect(announcedStatus(HINT_STATE, '')).toBe('Mindestens 2 Buchstaben eingeben')
	})

	it('announces the count and query for results', () => {
		expect(announcedStatus(results, 'basar')).toBe('7 Treffer für „basar“')
	})

	it('announces no results for the empty phase', () => {
		expect(announcedStatus({ ...HINT_STATE, phase: 'empty' }, 'xyz')).toBe(
			'Keine Treffer für „xyz“',
		)
	})
})
