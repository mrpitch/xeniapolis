import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { KarteiZeichen } from './kartei-zeichen'

describe('KarteiZeichen', () => {
	it('has the colours its kind has in the Kartei drawing', () => {
		expect(renderToStaticMarkup(<KarteiZeichen kind="querung" />)).toContain('fill-primary')
		expect(renderToStaticMarkup(<KarteiZeichen kind="halt" />)).toMatch(
			/fill-card stroke-foreground/,
		)
	})

	it('shows sample letters only for a kind that is told by them', () => {
		expect(renderToStaticMarkup(<KarteiZeichen kind="kuerzel" />)).toMatch(/<text[^>]*>Ro</)
		expect(renderToStaticMarkup(<KarteiZeichen kind="bahn" />)).not.toContain('<text')
	})

	it('shows a kind that is only words without a form', () => {
		const html = renderToStaticMarkup(<KarteiZeichen kind="text" />)
		expect(html).toMatch(/<text[^>]*>Abc</)
		expect(html).not.toContain('<path')
	})

	it('is hidden from a screen reader, which gets the name beside it', () => {
		expect(renderToStaticMarkup(<KarteiZeichen kind="marke" />)).toContain('aria-hidden="true"')
	})
})
