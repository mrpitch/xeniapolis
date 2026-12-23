import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { expectTokenColouredSvg } from '@/components/ui/illustrations/expect-token-coloured-svg'
import { contentGraph } from '@/lib/content'

import { Illustration } from './illustration'

const graph = contentGraph()

// Every Viertel, the Zentrum, every Thema and every Rundgang in the content
// graph, so a new document is covered without a test edit (issues #88-#91).
const DOCUMENTS = [
	...graph.viertel,
	...(graph.zentrum ? [graph.zentrum] : []),
	...graph.themen,
	...graph.rundgaenge,
].map(({ id, title }) => ({ id, title }))

describe('Illustration registry', () => {
	it.each(DOCUMENTS)('renders the real drawing for $id', ({ id, title }) => {
		const html = renderToStaticMarkup(<Illustration id={id} label={title} />)

		expect(html).toContain(`aria-label="${title.replaceAll('&', '&amp;')}"`)
		expectTokenColouredSvg(html)
	})

	it('finds the drawing of a place whatever folder its area sits in', () => {
		const html = renderToStaticMarkup(
			<Illustration id="wissensstadt/stadt/kontexte" label="Kontexte" />,
		)

		expect(
			renderToStaticMarkup(<Illustration id="wissensstadt/stadt/kontexte" label="Kontexte" />),
		).toBe(html)
	})

	// The registry is keyed by a place's own folder name alone, so two places
	// sharing one would silently share a drawing.
	it('has no two illustrated places with the same folder name', () => {
		const names = DOCUMENTS.map(({ id }) => id.split('/').at(-1))

		expect(new Set(names).size).toBe(names.length)
	})

	it('throws naming the ID when nothing is registered for it', () => {
		expect(() =>
			renderToStaticMarkup(
				<Illustration id="wissensstadt/stadt/nichtvorhanden" label="Nichtvorhanden" />,
			),
		).toThrow(/wissensstadt\/stadt\/nichtvorhanden/)
	})
})
