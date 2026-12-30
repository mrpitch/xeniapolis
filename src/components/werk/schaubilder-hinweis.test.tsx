import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SchaubilderHinweis } from './schaubilder-hinweis'

describe('SchaubilderHinweis', () => {
	it.each([
		[1, '1\u00a0Schaubild ansehen'],
		[4, 'Alle 4\u00a0Schaubilder ansehen'],
	])('leads to the overview and counts %i', (count, label) => {
		const html = renderToStaticMarkup(<SchaubilderHinweis url="/werk/schaubilder" count={count} />)

		expect(html).toContain('>Schaubilder</h2>')
		expect(html).toMatch(new RegExp(`href="/werk/schaubilder"[^>]*>${label}<`))
	})
})
