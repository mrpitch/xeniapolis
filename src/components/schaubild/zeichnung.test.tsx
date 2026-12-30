import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Zeichnung } from './zeichnung'

describe('Zeichnung', () => {
	it('fits the whole sheet and names it by its description', () => {
		const html = renderToStaticMarkup(
			<Zeichnung
				scene={{ width: 1280, height: 720, background: '#000000', nodes: [] }}
				imageBase="/content/plan"
				label="Ein Plan"
			/>,
		)

		expect(html).toContain('viewBox="0 0 1280 720"')
		expect(html).toContain('role="img" aria-label="Ein Plan"')
		expect(html).toContain('<rect width="1280" height="720" fill="#000000">')
	})

	it('is hidden from a screen reader without a description', () => {
		const html = renderToStaticMarkup(
			<Zeichnung
				scene={{ width: 1280, height: 720, background: '#000000', nodes: [] }}
				imageBase="/content/plan"
			/>,
		)

		expect(html).toMatch(/^<svg data-slot="zeichnung" aria-hidden="true"/)
		expect(html).not.toContain('role=')
	})
})
