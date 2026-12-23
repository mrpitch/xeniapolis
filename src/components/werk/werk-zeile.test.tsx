import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { WerkZeile } from './werk-zeile'

const graph = buildContentGraph(
	path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__/werk-detail-valid'),
)

function render(slug: string, number: number) {
	const werk = graph.getWerk(`atelier-fuer-innovationen/${slug}`)
	if (!werk) throw new Error(`fixture missing the Werk ${slug}`)
	return renderToStaticMarkup(
		<WerkZeile werk={werk} teile={graph.getTeileByWerk(werk.id)} number={number} />,
	)
}

describe('WerkZeile', () => {
	it('shows number, years, title and subtitle', () => {
		const html = render('ein-werk', 2)

		expect(html).toContain('>02</p>')
		expect(html).toContain('>1990 bis 1991</p>')
		expect(html).toMatch(
			/<h3[^>]*><a[^>]*href="\/atelier-fuer-innovationen\/ein-werk"[^>]*>Ein Werk</,
		)
		expect(html).toContain('>Ein Untertitel</p>')
	})

	it('names Stand, Teile, length and gaps in the meta line', () => {
		expect(render('ein-werk', 1)).toMatch(
			/>Stand:\u00a03\. Januar 1991 · Prolog, 2\u00a0Teile, 2\u00a0Anhänge · 12\u00a0Wörter · \d+\u00a0Lücken?<\/p>/,
		)
	})

	it('leads to the contents of the Werk', () => {
		expect(render('ein-werk', 1)).toMatch(
			/href="\/atelier-fuer-innovationen\/ein-werk"[^>]*>Inhalt ansehen</,
		)
	})

	it('leads straight to the text of a Werk with one Teil', () => {
		expect(render('kurzes-werk', 2)).toMatch(
			/href="\/atelier-fuer-innovationen\/kurzes-werk\/der-text"[^>]*>Lesen</,
		)
	})

	it('describes the button by the title', () => {
		const html = render('ein-werk', 1)
		const titleId = /<h3 id="([^"]+)"/.exec(html)?.[1]

		expect(titleId).toBeTruthy()
		expect(html).toContain(`aria-describedby="${titleId}"`)
	})
})
