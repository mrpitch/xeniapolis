import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StrangTeaser } from './strang-teaser'

const text = { text: 'Ein Satz.', link: 'Zum Strang' }

describe('StrangTeaser', () => {
	it.each([
		['wissensstadt', 'zentrum', 'Ein Stadtplatz mit Häuserzeile'],
		['atelier-fuer-innovationen', 'vier-werke', 'Vier Bücher nebeneinander'],
	] as const)('shows the drawing of %s with its label', (strang, drawing, label) => {
		const html = renderToStaticMarkup(
			<StrangTeaser link={{ strang, url: '/adresse', label: 'Testname' }} text={text} />,
		)

		expect(html).toContain(`data-slot="illustration-${drawing}"`)
		expect(html).toContain(`aria-label="${label}"`)
	})

	it('names the Strang, says a sentence and links to its front page', () => {
		const html = renderToStaticMarkup(
			<StrangTeaser
				link={{ strang: 'wissensstadt', url: '/adresse', label: 'Testname' }}
				text={text}
			/>,
		)

		expect(html).toMatch(/<h2[^>]*>Testname<\/h2>/)
		expect(html).toContain('>Ein Satz.</p>')
		expect(html).toMatch(/<a[^>]*href="\/adresse"[^>]*>Zum Strang</)
	})
})
