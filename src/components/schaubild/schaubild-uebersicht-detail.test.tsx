import path from 'node:path'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const graph = buildContentGraph(path.resolve('src/lib/content/__fixtures__/schaubild-valid'))
const WERK = 'atelier-fuer-innovationen/ein-werk'

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { SchaubildUebersichtDetail } = await import('./schaubild-uebersicht-detail')

describe('SchaubildUebersichtDetail', () => {
	const uebersicht = graph.getSchaubildUebersichtByWerk(WERK)
	if (!uebersicht) throw new Error('fixture missing the overview')
	const html = renderToStaticMarkup(<SchaubildUebersichtDetail uebersicht={uebersicht} />)
	const kacheln = html.split('data-slot="schaubild-kachel"').slice(1)

	it('links the title and a still picture of every released Schaubild to its page', () => {
		expect(html).toMatch(/data-pagefind-ignore=""[^>]*>Ein Werk<[^h]*<h1[^>]*>Schaubilder<\/h1>/)
		expect(
			[...html.matchAll(/href="([^"]*\/schaubilder\/[^"/]*)"/g)].map(([, href]) => href),
		).toEqual(
			['abbildung-1-vor-dem-anfang', 'der-plan-2', 'innen'].map(
				(slug) => `/${WERK}/schaubilder/${slug}`,
			),
		)
		expect(kacheln).toHaveLength(3)
		expect(kacheln[1]).toContain('>Der Plan</div>')
		for (const kachel of kacheln) expect(kachel).toContain('data-slot="zeichnung"')
		expect(html).not.toContain('Entwurf')
	})

	it('keeps the pictures from screen readers and the list out of the search index', () => {
		expect(html).toMatch(/<ul data-pagefind-ignore=""/)
		expect(kacheln[0]).toMatch(/<svg data-slot="zeichnung"[^>]* aria-hidden="true"/)
		expect(html).not.toContain('role="img"')
	})
})
