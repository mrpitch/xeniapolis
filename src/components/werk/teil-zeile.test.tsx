import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { buildContentGraph } from '@/lib/content'

import { TeilZeile } from './teil-zeile'

const graph = buildContentGraph(
	path.join(path.dirname(fileURLToPath(import.meta.url)), '__fixtures__/werk-detail-valid'),
)

function teilOf(slug: string) {
	const teil = graph.getTeil(`atelier-fuer-innovationen/ein-werk/${slug}`)
	if (!teil) throw new Error(`fixture missing the Teil ${slug}`)
	return teil
}

describe('TeilZeile', () => {
	it('shows number, title, length and reading time of a Teil and links to it', () => {
		const html = renderToStaticMarkup(<TeilZeile teil={teilOf('zweiter-teil')} />)

		expect(html).toContain('>II</p>')
		expect(html).toMatch(
			/href="\/atelier-fuer-innovationen\/ein-werk\/zweiter-teil"[^>]*>Zweiter Teil</,
		)
		expect(html).toContain('>2\u00a0Wörter</span>')
		expect(html).toContain('>1\u00a0Min.</span>')
		expect(html).toContain('ein-werk/zweiter-teil#anfang"')
	})

	it.each([
		['prolog', 'Prolog'],
		['notizen', 'Anhang'],
	])('names the role of the Teil "%s" instead of a number', (slug, role) => {
		expect(renderToStaticMarkup(<TeilZeile teil={teilOf(slug)} />)).toContain(`>${role}</p>`)
	})

	it('has no list without chapters', () => {
		expect(renderToStaticMarkup(<TeilZeile teil={teilOf('prolog')} />)).not.toContain(
			'data-slot="gliederung"',
		)
	})

	it('describes the switch by the title', () => {
		const html = renderToStaticMarkup(<TeilZeile teil={teilOf('erster-teil')} />)
		const titleId = /<h3 id="([^"]+)"/.exec(html)?.[1]

		expect(titleId).toBeTruthy()
		expect(html).toContain(`aria-describedby="${titleId}"`)
	})
})
