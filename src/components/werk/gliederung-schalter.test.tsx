import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { GliederungSchalter } from './gliederung-schalter'

it.each([true, false])('says what it controls and whether that is open: %s', (open) => {
	const html = renderToStaticMarkup(
		<GliederungSchalter open={open} controls="liste">
			Umschalten
		</GliederungSchalter>,
	)

	expect(html).toContain(`aria-expanded="${open}"`)
	expect(html).toContain('aria-controls="liste"')
	expect(html).toContain('Umschalten')
})
