import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'teil-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { TeilDetail } = await import('./teil-detail')

async function render(slug: string) {
	const teil = graph.getTeil(`atelier-fuer-innovationen/ein-werk/${slug}`)
	if (!teil) throw new Error(`fixture missing Teil ${slug}`)
	return renderToStaticMarkup(await TeilDetail({ teil }))
}

describe('TeilDetail', () => {
	it('names the Werk, the number and the title, and links the neighbours', async () => {
		const html = await render('erster-teil')

		expect(html).toContain('Ein Werk · Teil I · ca. 1 Min.')
		expect(html).toContain('Erster Teil')
		expect(html).toContain('href="/atelier-fuer-innovationen/ein-werk/prolog"')
		expect(html).toContain('In diesem Teil fehlt Text.')
	})

	it('gives a Prolog no number and says nothing about a complete manuscript', async () => {
		const html = await render('prolog')

		expect(html).toContain('Ein Werk · Prolog · ca. 1 Min.')
		expect(html).not.toContain('fehlt Text')
	})

	it('links no neighbour from a Teil that is not worked in, and says so', async () => {
		const html = await render('notizen')

		expect(html).toContain('Ein Werk · Anhang · ca. 1 Min.')
		expect(html).toContain('nie in seine Reihe eingearbeitet')
		expect(html).not.toContain('href="/atelier-fuer-innovationen/ein-werk/erster-teil"')
	})
})
