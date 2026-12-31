import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { pagefindOrigin } from './pagefind-origin'

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const graph = buildContentGraph(path.join(repoRoot, 'e2e/__fixtures__/content'))

const ATELIER = 'atelier-fuer-innovationen'

describe('pagefindOrigin', () => {
	it('names the Strang as a filter on a page of the Wissensstadt', () => {
		expect(pagefindOrigin(graph, 'wissensstadt/stadt/kontexte')).toEqual({
			'data-pagefind-filter': 'strang[data-search-strang]',
			'data-search-strang': 'Stadt aus Testtexten',
		})
	})

	it('adds the Werk as a filter on its own page', () => {
		expect(pagefindOrigin(graph, `${ATELIER}/haus-am-hang`)).toEqual({
			'data-pagefind-filter': 'strang[data-search-strang], werk[data-search-werk]',
			'data-search-strang': 'Atelier aus Testtexten',
			'data-search-werk': 'Das Haus am Hang',
		})
	})

	it('adds the Teil as metadata, not as a filter', () => {
		expect(pagefindOrigin(graph, `${ATELIER}/haus-am-hang/das-dach`)).toEqual({
			'data-pagefind-filter': 'strang[data-search-strang], werk[data-search-werk]',
			'data-pagefind-meta': 'teil[data-search-teil]',
			'data-search-strang': 'Atelier aus Testtexten',
			'data-search-werk': 'Das Haus am Hang',
			'data-search-teil': 'Teil II',
		})
	})

	it.each([
		['prolog', 'Prolog'],
		['werkzeug', 'Anhang'],
	])('names %s by its role, as it has no number', (slug, label) => {
		expect(pagefindOrigin(graph, `${ATELIER}/haus-am-hang/${slug}`)).toMatchObject({
			'data-search-teil': label,
		})
	})

	it('names no Teil when it is the only one of its Werk', () => {
		const origin = pagefindOrigin(graph, `${ATELIER}/kleines-heft/das-heft`)

		expect(origin).toMatchObject({ 'data-search-werk': 'Das kleine Heft' })
		expect(origin).not.toHaveProperty('data-search-teil')
	})

	it('names the Werk, and no Teil, on the overview of its Schaubilder', () => {
		const origin = pagefindOrigin(graph, `${ATELIER}/haus-am-hang/schaubilder`)

		expect(origin).toMatchObject({ 'data-search-werk': 'Das Haus am Hang' })
		expect(origin).not.toHaveProperty('data-search-teil')
	})

	it.each([
		['abbildung-1-der-gro-e-plan', 'Anhang'],
		['der-hammer-im-plan', undefined],
	])('names the Teil of a Schaubild only through its Abbildung (%s)', (slug, teil) => {
		const origin = pagefindOrigin(graph, `${ATELIER}/haus-am-hang/werkzeug/schaubilder/${slug}`)

		expect(origin['data-search-werk']).toBe('Das Haus am Hang')
		expect(origin['data-search-teil']).toBe(teil)
	})

	it.each([['impressum'], [undefined]])('is empty outside the Stränge (%s)', (documentId) => {
		expect(pagefindOrigin(graph, documentId)).toEqual({})
	})
})
