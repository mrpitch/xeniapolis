import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SchaubildLink } from './schaubild-link'

const PLAN = '/werk/schaubilder/plan'

// With an address to read it is in herkunft.test.ts and e2e/fixture-build/schaubild-frei.spec.ts.
describe('SchaubildLink', () => {
	it.each([false, true])('is the plain link in the exported page, isReturn %s', (isReturn) => {
		const html = renderToStaticMarkup(
			<SchaubildLink href={PLAN} isReturn={isReturn} title="Der Plan">
				Plan
			</SchaubildLink>,
		)

		expect(html).toContain('href="/werk/schaubilder/plan"')
		expect(html).toMatch(/<a [^>]*title="Der Plan"[^>]*>Plan<\/a>/)
		expect(html).not.toMatch(/isreturn/i)
	})
})
