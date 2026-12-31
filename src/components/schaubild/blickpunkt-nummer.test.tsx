import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BlickpunktNummer } from './blickpunkt-nummer'

describe('BlickpunktNummer', () => {
	it('shows the number', () => {
		expect(renderToStaticMarkup(<BlickpunktNummer>3</BlickpunktNummer>)).toMatch(
			/^<span data-slot="blickpunkt-nummer"[^>]*>3<\/span>$/,
		)
	})
})
