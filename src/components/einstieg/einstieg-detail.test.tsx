import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { Seite } from '@/lib/content'
import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'einstieg-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph
let currentGraph = graph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => currentGraph,
}))

const { EinstiegDetail } = await import('./einstieg-detail')

async function render(changes: Partial<Seite> = {}) {
	const seite = graph.getSeite('atelier-fuer-innovationen')
	if (!seite) throw new Error('fixture missing the Einstieg')
	return renderToStaticMarkup(await EinstiegDetail({ seite: { ...seite, ...changes } }))
}

afterEach(() => {
	currentGraph = graph
})

describe('EinstiegDetail', () => {
	it('opens with the person, the number of Werke, title and introduction', async () => {
		const html = await render()

		expect(html).toContain('>Test Person · 2 Werke</p>')
		expect(html).toContain('>Atelier</h1>')
		expect(html).toContain('>Eine Einleitung.</p>')
	})

	it('numbers the Werke in their order, only the first with a filled button', async () => {
		const [, ...zeilen] = (await render()).split('data-slot="werk-zeile"')

		expect(zeilen).toHaveLength(2)
		expect(zeilen[0]).toMatch(/>01<.*>Ein Werk</)
		expect(zeilen[1]).toMatch(/>02<.*>Kurzes Werk</)
		expect(zeilen.map((zeile) => zeile.includes('bg-primary'))).toEqual([true, false])
	})

	it('ends with the note on the person and the link to their page', async () => {
		const html = await render()

		expect(html).toContain('>Ein Satz zur Person.</p>')
		expect(html).toMatch(/href="\/wissensstadt\/mitwirkende\/test-person"[^>]*>Zu Test Person</)
	})

	it('leaves the person out when the Einstieg names none', async () => {
		const html = await render({ zurPerson: undefined })

		expect(html).toContain('>2 Werke</p>')
		expect(html).not.toContain('Zur Person')
	})

	it('links to the related texts in the Bibliothek (issue #322)', async () => {
		const html = await render()

		expect(html).toContain('>Weitere Texte</h2>')
		expect(html).toMatch(/href="\/wissensstadt\/bibliothek\?typ=aufsatz"[^>]*>Zur Bibliothek</)
	})

	it('links to them without a note on the person too', async () => {
		expect(await render({ zurPerson: undefined })).toContain('>Weitere Texte</h2>')
	})

	it('has neither heading nor link without a related text', async () => {
		currentGraph = { ...graph, aufsaetze: [] }
		const html = await render()

		expect(html).toContain('Zur Person')
		expect(html).not.toContain('Weitere Texte')
		expect(html).not.toContain('/wissensstadt/bibliothek')

		expect(await render({ zurPerson: undefined })).not.toContain('md:grid-cols-2')
	})
})
