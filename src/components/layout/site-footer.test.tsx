import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { buildContentGraph } from '@/lib/content'

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__')
const graph = buildContentGraph(path.join(fixturesDir, 'straenge'))

vi.mock('@/lib/content', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/content')>()),
	contentGraph: () => graph,
}))

const { SiteFooter } = await import('./site-footer')

describe('SiteFooter', () => {
	it.each([
		'wissensstadt/eine-seite',
		'atelier-fuer-innovationen/ein-werk',
		'impressum',
		undefined,
	])(
		'has the same columns on every page, one per Strang and one for the legal pages: %s',
		(documentId) => {
			const columns = renderToStaticMarkup(<SiteFooter documentId={documentId} />)
				.split('data-slot="footer-column"')
				.slice(1)
				.map((column) => ({
					label: /<p[^>]*>([^<]*)</.exec(column)?.[1],
					hrefs: [...column.split('</ul>')[0].matchAll(/href="([^"]*)"/g)].map((link) => link[1]),
				}))

			expect(columns).toEqual([
				{ label: 'Test-Tagline', hrefs: ['/wissensstadt/eine-seite'] },
				{ label: 'Atelier-Tagline', hrefs: ['/atelier-fuer-innovationen/ein-werk'] },
				{ label: 'Rechtliches', hrefs: ['/impressum'] },
			])
		},
	)
})
