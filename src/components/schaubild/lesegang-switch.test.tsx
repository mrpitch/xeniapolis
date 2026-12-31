import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LesegangSwitch } from './lesegang-switch'

function handleFreiChange() {}

describe('LesegangSwitch', () => {
	it.each([
		[false, 'true', 'false'],
		[true, 'false', 'true'],
	])('marks the current way through the picture, isFrei %s', (isFrei, lesegang, frei) => {
		const html = renderToStaticMarkup(
			<LesegangSwitch isFrei={isFrei} onFreiChange={handleFreiChange} />,
		)

		expect(html).toContain('aria-label="Weg durch das Bild"')
		expect(html).toMatch(new RegExp(`aria-pressed="${lesegang}"[^>]*>Lesegang<`))
		expect(html).toMatch(new RegExp(`aria-pressed="${frei}"[^>]*>Frei<`))
	})
})
