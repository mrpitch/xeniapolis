import { describe, expect, it } from 'vitest'

import { satzUrl, stelleOf } from './stelle'

describe('satzUrl (issue #372)', () => {
	it.each<[name: string, opening: string, text: string]>([
		['plain words', 'Vor der Bank liegt', 'Vor%20der%20Bank%20liegt'],
		[
			'German quotes and umlauts',
			'Die „größte“ Übung',
			'Die%20%E2%80%9Egr%C3%B6%C3%9Fte%E2%80%9C%20%C3%9Cbung',
		],
		['a line break of the source', 'Ein Absatz\n\tmit  Umbruch ', 'Ein%20Absatz%20mit%20Umbruch'],
		// These three have a meaning of their own in a text fragment.
		['a hyphen, a comma and an ampersand', 'Auf-Bau, A & B', 'Auf%2DBau%2C%20A%20%26%20B'],
		['brackets and a number sign', 'Im Auf (22) #1', 'Im%20Auf%20(22)%20%231'],
	])('builds the text fragment from %s', (_name, opening, text) => {
		expect(satzUrl('/werk/teil#der-platz', opening)).toBe(`/werk/teil#der-platz:~:text=${text}`)
	})

	it('needs no anchor', () => {
		expect(satzUrl('/werk/teil', 'Vor der')).toBe('/werk/teil#:~:text=Vor%20der')
	})
})

describe('stelleOf', () => {
	const heading = { id: 'der-platz', title: 'Der Platz' }

	it('leads to the section, or to its sentence with the words that open it', () => {
		expect(stelleOf('/teil', heading)).toEqual({
			title: 'Der Platz',
			anchor: 'der-platz',
			url: '/teil#der-platz',
		})
		expect(stelleOf('/teil', heading, 'Vor der').url).toBe('/teil#der-platz:~:text=Vor%20der')
		expect(stelleOf('/teil')).toEqual({ url: '/teil' })
	})
})
