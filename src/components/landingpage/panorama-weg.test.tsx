import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PanoramaWeg } from './panorama-weg'

describe('PanoramaWeg', () => {
	// Where the lines stand needs a browser: e2e/fixture-build/landingpage.spec.ts.
	it('draws a dashed path stacked and side by side, hidden from assistive technology', () => {
		const html = renderToStaticMarkup(<PanoramaWeg />)

		expect(html.match(/stroke-dasharray="4 6"/g)).toHaveLength(2)
		expect(html).toMatch(/<svg[^>]*data-slot="panorama-weg-stacked"[^>]*aria-hidden="true"/)
		expect(html).toMatch(/<div[^>]*data-slot="panorama-weg"[^>]*aria-hidden="true"/)
	})
})
