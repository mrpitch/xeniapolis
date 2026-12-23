import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from './graph'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'sitemap-all-types'))

vi.mock('./graph', async (importOriginal) => ({
	...(await importOriginal<typeof import('./graph')>()),
	contentGraph: () => fixtureGraph,
}))

const { findDocument, resolveInAreaOf, routeSegments } = await import('./document-route')

describe('findDocument', () => {
	it.each([
		['viertel', ['ein-viertel'], 'wissensstadt/stadt/ein-viertel'],
		['kapitel', ['ein-viertel', 'kapitel-1'], 'wissensstadt/leitthema/ein-kapitel'],
		[
			'abschnitt',
			['ein-viertel', 'kapitel-1', '1'],
			'wissensstadt/leitthema/ein-kapitel/ein-abschnitt',
		],
		['thema', ['ein-thema'], 'wissensstadt/themen/ein-thema'],
		['rundgang', ['ein-rundgang'], 'wissensstadt/rundgaenge/ein-rundgang'],
		['station', ['ein-rundgang', '1'], 'wissensstadt/rundgaenge/ein-rundgang/eine-station'],
		['ereignis', ['ein-ereignis'], 'wissensstadt/chronik/ein-ereignis'],
	] as const)('finds a %s by its segments below its area', (kind, segments, id) => {
		expect(findDocument(kind, ...segments)?.id).toBe(id)
	})

	it('finds nothing for a document of another type or an unknown address', () => {
		expect(findDocument('viertel', 'zentrum')).toBeUndefined()
		expect(findDocument('viertel', 'nichtvorhanden')).toBeUndefined()
	})
})

describe('resolveInAreaOf', () => {
	it('finds a document of any type in the area the given type shares', () => {
		expect(resolveInAreaOf('aufsatz', 'ein-dossier')).toMatchObject({
			kind: 'dossier',
			document: { id: 'wissensstadt/bibliothek/dossiers/ein-dossier' },
		})
	})
})

describe('routeSegments', () => {
	it.each([
		['abschnitt', '/wissensstadt/stadt/ein-viertel/kapitel-1/2', ['ein-viertel', 'kapitel-1', '2']],
		['dossierEintrag', '/wissensstadt/bibliothek/ein-dossier/3', ['ein-dossier', '3']],
		['person', '/wissensstadt/mitwirkende/eine-person', ['eine-person']],
	] as const)('gives a %s route the segments below its area', (kind, url, segments) => {
		expect(routeSegments(kind, url)).toEqual(segments)
	})
})
