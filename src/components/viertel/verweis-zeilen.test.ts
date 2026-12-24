import path from 'node:path'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { buildVerweisZeilen } from './verweis-zeilen'

const VIERTEL = 'wissensstadt/stadt/ein-viertel'
const directory = path.resolve('src/lib/content/__fixtures__/atelier-viertel-verweis')
const TEIL_URL = '/atelier-fuer-innovationen/ein-werk/ein-teil#rundgang-2'

describe('buildVerweisZeilen', () => {
	it('names the heading and the Werk, and links to the heading', () => {
		expect(buildVerweisZeilen(buildContentGraph(directory), VIERTEL)).toEqual([
			{ title: 'Rundgang', meta: 'Ein Werk', href: TEIL_URL },
		])
	})

	it('names the Teil, too, in a Werk with several', () => {
		const [first] = buildVerweisZeilen(buildContentGraph(directory, { development: true }), VIERTEL)

		expect(first).toEqual({ title: 'Rundgang', meta: 'Ein Werk · Teil 1', href: TEIL_URL })
	})

	it('says that a heading with only a number has no title', () => {
		const [, second] = buildVerweisZeilen(
			buildContentGraph(directory, { development: true }),
			VIERTEL,
		)

		expect(second.title).toBe('4.1 Ohne Titel')
	})
})
