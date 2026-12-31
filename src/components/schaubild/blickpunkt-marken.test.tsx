import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BlickpunktMarken } from './blickpunkt-marken'

const frame = { x: 10, y: 40, width: 200, height: 100 }

function handleNext() {}

describe('BlickpunktMarken', () => {
	it('has the frame with the number, for the eye only', () => {
		const html = renderToStaticMarkup(
			<BlickpunktMarken
				nummer={3}
				places={{ frame, current: [{ x: 10, y: 12, width: 28, height: 28 }] }}
				onNext={handleNext}
			/>,
		)

		expect(html).toMatch(
			/data-slot="blickpunkt-rahmen" aria-hidden="true"[^>]*style="left:10px;top:40px;width:200px;height:100px"/,
		)
		expect(html).toMatch(
			/data-slot="blickpunkt-nummer"[^>]*aria-hidden="true"[^>]*style="left:10px;top:12px"[^>]*>3</,
		)
		expect(html).not.toContain('<button')
	})

	it('has the mark of the next one as a button that names it', () => {
		const html = renderToStaticMarkup(
			<BlickpunktMarken
				nummer={3}
				places={{ frame, current: [], next: { x: 5, y: 6, width: 28, height: 28 } }}
				nextTitle="Das Beet"
				onNext={handleNext}
			/>,
		)

		expect(html).toMatch(/<button[^>]*aria-label="Blickpunkt 4: Das Beet"[^>]*left:5px;top:6px/)
	})
})
