import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { HerkunftLink } from './herkunft-link'

// With an address to read it is in herkunft.test.ts and e2e/fixture-build/schaubild-frei.spec.ts.
it('is not in the exported page, which has no address yet', () => {
	const ziele = [{ url: '/werk/schaubilder/plan', title: 'Der Plan', count: 3 }]
	expect(renderToStaticMarkup(<HerkunftLink ziele={ziele} />)).toBe('')
})
