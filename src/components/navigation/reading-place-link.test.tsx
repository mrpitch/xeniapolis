import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { ReadingPlaceLink } from './reading-place-link'

// Going back: e2e/fixture-build/teil.spec.ts.
it('is a plain link', () => {
	expect(
		renderToStaticMarkup(
			<ReadingPlaceLink href="#ziel" className="ziel">
				Ziel
			</ReadingPlaceLink>,
		),
	).toBe('<a data-slot="reading-place-link" class="ziel" href="#ziel">Ziel</a>')
})
