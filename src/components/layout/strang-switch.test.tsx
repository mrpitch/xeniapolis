import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StrangSwitch } from './strang-switch'

describe('StrangSwitch', () => {
	// The open menu, its marked Strang and the keyboard need a browser:
	// e2e/fixture-build/strang-switch.spec.ts.
	it('names its button and announces a closed menu', () => {
		const html = renderToStaticMarkup(
			<StrangSwitch
				siteName="Testname"
				strang="wissensstadt"
				straenge={[{ strang: 'wissensstadt', url: '/wissensstadt', label: 'Testname' }]}
				overviewUrl="/"
				align="start"
			/>,
		)

		expect(html).toContain('aria-label="Strang wechseln"')
		expect(html).toContain('aria-haspopup="menu"')
		expect(html).toContain('aria-expanded="false"')
	})
})
