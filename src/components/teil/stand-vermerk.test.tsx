import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StandVermerk } from './stand-vermerk'

const umfang = { stand: 'Frühjahr 1999', wordCount: 18080, readingTimeMinutes: 91 }

describe('StandVermerk', () => {
	it('gives the date, the length and the reading time', () => {
		const html = renderToStaticMarkup(<StandVermerk {...umfang} />)

		expect(html).toContain(
			'Stand:\u00a0Frühjahr 1999 · 18.080\u00a0Wörter · 1\u00a0Std. 31\u00a0Min.',
		)
		expect(html).not.toContain('<a ')
	})

	it('links the Werkgeschichte if there is something to tell', () => {
		const html = renderToStaticMarkup(
			<StandVermerk {...umfang} werkgeschichteUrl="/werkgeschichte#werk" />,
		)

		expect(html).toMatch(/<a [^>]*href="\/werkgeschichte#werk"[^>]*>Zur Werkgeschichte</)
	})

	it('keeps the date and the length out of the search index', () => {
		const html = renderToStaticMarkup(<StandVermerk {...umfang} />)

		expect(html).toMatch(/<p data-pagefind-ignore=""[^>]*>Stand:/)
	})
})
