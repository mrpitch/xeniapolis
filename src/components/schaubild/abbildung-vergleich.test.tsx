import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { AbbildungVergleich } from './abbildung-vergleich'

describe('AbbildungVergleich', () => {
	it('is closed at first and names what it opens', () => {
		const html = renderToStaticMarkup(<AbbildungVergleich src="/content/plan.svg" alt="Ein Plan" />)

		expect(html).toContain('aria-label="Bild der Abbildung zum Vergleich"')
		expect(html).toMatch(/<button[^>]*aria-expanded="false"[^>]*>Abbildung daneben zeigen</)
		expect(html).not.toContain('<img')
	})
})
