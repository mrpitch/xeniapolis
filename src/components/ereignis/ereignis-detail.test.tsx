import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'ereignis-detail-valid'))
// The real getBody resolves MDX through a Vite dynamic import of src/content,
// which a fixture directory isn't part of; the body itself isn't under test.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { EreignisDetail } = await import('./ereignis-detail')

function getEreignis(id: string) {
	const ereignis = graph.getEreignis(id)
	if (!ereignis) throw new Error(`fixture missing Ereignis ${id}`)
	return ereignis
}

describe('EreignisDetail', () => {
	it('renders the eyebrow from typ, zeitraum and ort, the title and the lead', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)

		expect(html).toContain('Ausstellung · Platzhalter-Zeitraum voll. · Platzhalter-Ort voll.')
		expect(html).toContain('Ereignis mit allem')
		expect(html).toContain('Platzhalter-Text für das volle Ereignis.')
	})

	it('shows every set Steckbrief-Fakt, Veranstalter and Anlass included', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)

		expect(html).toContain('Veranstalter')
		expect(html).toContain('Platzhalter-Veranstalter.')
		expect(html).toContain('Anlass')
		expect(html).toContain('Platzhalter-Anlass.')
	})

	it('leaves Veranstalter and Anlass out for an Ereignis that does not set them', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)

		expect(html).not.toContain('Veranstalter')
		expect(html).not.toContain('Anlass')
	})

	it('shows Veranstalter without Anlass for an Ereignis that sets only one of them', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-andere-art') }),
		)

		expect(html).toContain('Veranstalter')
		expect(html).toContain('Platzhalter-Veranstalter andere Art.')
		expect(html).not.toContain('Anlass')
	})

	it('renders the Zum Thema section with the Themen-Ort for an Ereignis that sets themaId', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)

		expect(html).toContain('data-slot="zum-thema"')
		expect(html).toContain('Zum Thema · Ein Thema')
		expect(html).toContain('Platzhalter-Leitsatz für das Thema.')
	})

	it('leaves the whole Zum Thema section out for an Ereignis without a themaId', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)

		expect(html).not.toContain('data-slot="zum-thema"')
		expect(html).not.toContain('Zum Thema')
	})

	it('shows the Themen-Ort card in the right rail only when themaId is set', async () => {
		const htmlVoll = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)
		expect(htmlVoll).toContain('Themen-Ort im Viertel 01 · Ein Viertel')

		const htmlMinimal = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)
		expect(htmlMinimal).not.toContain('Themen-Ort im Viertel')
	})

	it('shows the Dossier card in the right rail only when a Dossier names the Ereignis', async () => {
		const htmlVoll = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)
		expect(htmlVoll).toContain('Ein Dossier')

		const htmlMinimal = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)
		expect(htmlMinimal).not.toContain('Ein Dossier')
	})

	it('shows the Im Original card only when originalUrl is set', async () => {
		const htmlVoll = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)
		expect(htmlVoll).toContain('Im Original')
		expect(htmlVoll).toContain('example.com/original')

		const htmlMinimal = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)
		expect(htmlMinimal).not.toContain('Im Original')
	})

	it('always shows the Chronik-year card in the right rail, linking to the Chronik Seite', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-minimal') }),
		)

		expect(html).toContain('1995 in der Chronik')
		expect(html).toContain('Projektgeschichte')
		expect(html).toContain('href="/wissensstadt/chronik"')
	})

	it('lists only Ereignisse of the same typ in the left rail, sorted by jahr', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)
		const leftRail = html.slice(
			html.indexOf('data-slot="inhaltsseite-left-rail"'),
			html.indexOf('data-slot="inhaltsseite-content"'),
		)

		const minimalIndex = leftRail.indexOf('Ereignis minimal')
		const vollIndex = leftRail.indexOf('Ereignis voll')
		expect(minimalIndex).toBeGreaterThan(-1)
		expect(vollIndex).toBeGreaterThan(minimalIndex)
		expect(leftRail).not.toContain('Ereignis andere Art')
		expect(leftRail).toContain('Ausstellungen · 2')
	})

	it('offers the previous Ereignis of the same typ as a neighbour in the Ortsleiste', async () => {
		const html = renderToStaticMarkup(
			await EreignisDetail({ ereignis: getEreignis('wissensstadt/chronik/ereignis-voll') }),
		)
		const ortsleiste = html.slice(0, html.indexOf('data-slot="inhaltsseite-layout"'))

		expect(ortsleiste).toContain('Ereignis minimal')
	})
})
