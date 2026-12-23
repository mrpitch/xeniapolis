import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MatrixRahmen } from './matrix-rahmen'

// Scrolling needs a layout: e2e/fixture-build/textbausteine.spec.ts.
describe('MatrixRahmen', () => {
	it('gives no hint before it knows that its content is too wide', () => {
		const html = renderToStaticMarkup(
			<MatrixRahmen label="Tabelle 1">
				<p>Inhalt</p>
			</MatrixRahmen>,
		)

		expect(html).toContain('Inhalt')
		expect(html).not.toContain('Tabelle seitlich verschieben')
		expect(html).not.toContain('tabindex')
	})
})
