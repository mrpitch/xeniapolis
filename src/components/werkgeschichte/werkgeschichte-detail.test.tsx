import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const fixtureGraph = buildContentGraph(path.join(fixturesDir, 'werkgeschichte-detail-valid'))
// The real getBody imports MDX from src/content, which a fixture directory isn't part of.
const graph = { ...fixtureGraph, getBody: async () => () => null } as typeof fixtureGraph

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { WerkgeschichteDetail } = await import('./werkgeschichte-detail')

async function render() {
	const seite = graph.getSeite('atelier-fuer-innovationen/werkgeschichte')
	if (!seite) throw new Error('fixture missing the Werkgeschichte')
	return renderToStaticMarkup(await WerkgeschichteDetail({ seite }))
}

describe('WerkgeschichteDetail', () => {
	it('opens with kicker, title and introduction', async () => {
		const html = await render()

		expect(html).toContain('Zwei Werke · 1990 bis 1998')
		expect(html).toContain('>Werkgeschichte</h1>')
		expect(html).toContain('Eine Einleitung.')
	})

	it('lists every Fassung by date, a year once, and an anchor per Werk', async () => {
		const [, ...items] = (await render()).split('data-slot="fassung-eintrag"')

		expect(items).toHaveLength(3)
		expect(items.map((item) => item.includes('>1990</span>'))).toEqual([true, false, false])
		expect(items.map((item) => /^[^>]*id="([^"]+)"/.exec(item)?.[1])).toEqual([
			'ein-werk',
			undefined,
			'kurzes-werk',
		])
	})
})
