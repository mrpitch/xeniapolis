import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LookSwitch } from './look-switch'

function handleLookChange() {}

describe('LookSwitch', () => {
	it('names the two drawings and marks the current one', () => {
		const html = renderToStaticMarkup(
			<LookSwitch look="original" onLookChange={handleLookChange} />,
		)

		expect(html).toContain('aria-label="Zeichnung im Aussehen"')
		expect(html).toMatch(/aria-pressed="false"[^>]*>Kartei</)
		expect(html).toMatch(/aria-pressed="true"[^>]*>Original</)
	})
})
