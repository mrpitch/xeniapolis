import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'werk-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { WerkDetail } = await import('./werk-detail')

describe('WerkDetail', () => {
	it('shows the title and links every Teil, the numbered ones with their number', async () => {
		const werk = graph.getWerk('atelier-fuer-innovationen/ein-werk')
		if (!werk) throw new Error('fixture missing the Werk')
		const html = renderToStaticMarkup(await WerkDetail({ werk }))

		expect(html).toContain('Ein Werk')
		expect(html).toContain('href="/atelier-fuer-innovationen/ein-werk/prolog"')
		expect(html).toContain('>Prolog</a>')
		expect(html).toContain('>Teil I: Erster Teil</a>')
	})
})
