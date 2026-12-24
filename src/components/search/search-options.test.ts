import { describe, expect, it } from 'vitest'

import type { SearchHit } from '@/lib/search'

import { layoutSearchOptions, searchOptionDomId } from './search-options'

function hit(url: string, subUrls: string[] = []): SearchHit {
	return {
		id: url,
		url,
		title: url,
		type: undefined,
		strang: undefined,
		place: undefined,
		werk: undefined,
		teil: undefined,
		excerpt: '',
		subResults: subUrls.map((subUrl) => ({ title: subUrl, url: subUrl, excerpt: '' })),
	}
}

describe('layoutSearchOptions', () => {
	it('lists every hit followed by its heading hits, with each hit start index', () => {
		const layout = layoutSearchOptions([
			hit('/a', ['/a#1', '/a#2']),
			hit('/b'),
			hit('/c', ['/c#1']),
		])

		expect(layout.urls).toEqual(['/a', '/a#1', '/a#2', '/b', '/c', '/c#1'])
		expect(layout.hitStarts).toEqual([0, 3, 4])
	})

	it('is empty without hits', () => {
		expect(layoutSearchOptions([])).toEqual({ urls: [], hitStarts: [] })
	})
})

describe('searchOptionDomId', () => {
	it('is stable per index', () => {
		expect(searchOptionDomId(3)).toBe('search-option-3')
	})
})
