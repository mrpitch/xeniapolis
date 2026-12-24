import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { evaluateBody, visibleText } from '@/components/teil/__fixtures__/render-body'
import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'aufsatz-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test
// (toc.ts's own tests cover H2 extraction from the raw body string).
// Where a test needs the body, it is compiled from the document's own.
const graph = {
	...fixtureGraph,
	getBody: async (id: string) => () =>
		id.endsWith('mit-fussnoten') ? evaluateBody(fixtureGraph.getAufsatz(id)?.body ?? '') : null,
} as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { AufsatzDetail } = await import('./aufsatz-detail')

async function render(aufsatzId: string) {
	const aufsatz = graph.getAufsatz(aufsatzId)
	if (!aufsatz) throw new Error(`fixture content has no ${aufsatzId}`)
	return renderToStaticMarkup(await AufsatzDetail({ aufsatz }))
}

describe('AufsatzDetail', () => {
	it('shows the eyebrow with jahr, the title, the author byline and the right rail cards', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/vollstaendig')

		expect(html).toContain('Aufsatz · 1995 · ca. 1 Min. · Viertel 01 Kontexte')
		expect(html).toMatch(/<h1[^>]*>Städte des Wissens<\/h1>/)
		expect(html).toContain('data-slot="lead"')
		expect(html).toContain('Helmut Volkmann, München')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Zum Aufsatz')
		expect(html).toContain('Viertel 01 · Kontexte')
		expect(html).toContain('Hier ist der Aufsatz verortet')
		expect(html).toContain(`href="${graph.getViertel('wissensstadt/stadt/kontexte')!.url}"`)
		expect(html).toContain('Cities of Knowledge')
		expect(html).toContain('Englische Fassung')
		expect(html).toContain(
			`href="${graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/englische-fassung')!.url}"`,
		)
		expect(html).toContain('Im Original')
		expect(html).toContain('xeniapolis.de/ins/aufstz05.html')
		expect(html).toContain('href="https://xeniapolis.de/ins/aufstz05.html"')
	})

	it('lists the body\'s H2 headings as jump links in the "Inhalt" rail, in order', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/vollstaendig')

		expect(html).toContain('data-slot="inhaltsseite-left-rail"')
		expect(html).toContain('Inhalt')
		const aufsatz = graph.getAufsatz('wissensstadt/bibliothek/aufsaetze/vollstaendig')!
		expect(aufsatz.toc).toEqual([
			{
				id: 'schauen-lernen-und-phantasie-entwickeln',
				title: 'Schauen, Lernen und Phantasie entwickeln',
			},
			{ id: 'etwas-vollig-neues-wagen', title: 'Etwas völlig Neues wagen' },
		])
		expect(html).toContain('href="#schauen-lernen-und-phantasie-entwickeln"')
		expect(html).toContain('href="#etwas-vollig-neues-wagen"')
	})

	it('omits the jahr segment, the author byline, the "Inhalt" rail (no reserved track) and the English/Original cards when unset', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/schlicht')

		expect(html).toContain('Aufsatz · ca. 1 Min. · Viertel 01 Kontexte')
		expect(html).not.toContain('Aufsatz · 1995')
		expect(html).not.toContain('data-slot="lead"')

		expect(html).not.toContain('<details')
		expect(html).not.toContain('data-slot="inhaltsseite-left-rail"')

		expect(html).toContain('data-slot="inhaltsseite-right-rail"')
		expect(html).toContain('Viertel 01 · Kontexte')
		expect(html).not.toContain('Englische Fassung')
		expect(html).not.toContain('Im Original')
	})

	it('names and links the Werk of an Aufsatz without a Viertel (issue #322)', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/nur-werk')

		expect(html).toContain('Aufsatz · ca. 1 Min. · Werk Ein Werk')
		expect(html).toContain('href="/atelier-fuer-innovationen/ein-werk"')
		expect(html).toContain('Der Aufsatz gehört zu diesem Werk')
		expect(html).not.toContain('Viertel')
	})

	it('links both the Viertel and the Werk of an Aufsatz that names both', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/viertel-und-werk')

		expect(html).toContain('Aufsatz · ca. 1 Min. · Viertel 01 Kontexte')
		expect(html).toContain('href="/wissensstadt/stadt/kontexte"')
		expect(html).toContain('href="/atelier-fuer-innovationen/ein-werk"')
	})

	it('numbers the footnotes of an Aufsatz and lists them after the text (issue #352)', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/mit-fussnoten')

		expect([...html.matchAll(/id="(fussnote_\d_ziffer)"/g)].map(([, id]) => id)).toEqual([
			'fussnote_1_ziffer',
			'fussnote_2_ziffer',
		])
		expect(html).toContain('data-slot="fussnoten-liste"')
		expect(visibleText(html)).toContain(
			'Fußnoten 1 Der erste erfundene Stein. Zurück zum Text 2 Aus dem erfundenen Wald.',
		)
	})

	it('tells apart the matrices of an Aufsatz that have no title', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/mit-fussnoten')

		expect(html).toContain('aria-label="Tabelle ohne Titel 1"')
		expect(html).toContain('aria-label="Tabelle ohne Titel 2"')
	})

	it('has no list without a footnote', async () => {
		const html = await render('wissensstadt/bibliothek/aufsaetze/nur-werk')

		expect(html).not.toContain('data-slot="fussnoten-liste"')
	})
})
