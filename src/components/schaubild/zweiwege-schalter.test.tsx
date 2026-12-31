import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ZweiwegeSchalter } from './zweiwege-schalter'

function handleValueChange() {}

describe('ZweiwegeSchalter', () => {
	it('has a button for each side and marks the one that is on', () => {
		const html = renderToStaticMarkup(
			<ZweiwegeSchalter
				aria-label="Richtung"
				value="b"
				onValueChange={handleValueChange}
				options={[
					{ value: 'a', label: 'Hin' },
					{ value: 'b', label: 'Her' },
				]}
			/>,
		)

		expect(html).toContain('aria-label="Richtung"')
		expect(html).toMatch(/aria-pressed="false"[^>]*>Hin</)
		expect(html).toMatch(/aria-pressed="true"[^>]*>Her</)
	})
})
