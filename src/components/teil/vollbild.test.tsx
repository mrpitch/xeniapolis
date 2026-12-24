import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Vollbild } from '@/components/teil/vollbild'

describe('Vollbild', () => {
	it('is closed at first, so the page has the picture only once', () => {
		const html = renderToStaticMarkup(
			<Vollbild unterschrift="Abbildung 1">
				<span>Ein Netz</span>
			</Vollbild>,
		)

		expect(html).toMatch(/^<button[^>]*aria-haspopup="dialog"/)
		expect(html).not.toContain('Ein Netz')
	})

	it('is opened by its visible label when the picture has no caption', () => {
		const html = renderToStaticMarkup(
			<Vollbild>
				<span>Ein Netz</span>
			</Vollbild>,
		)

		expect(html).toContain('Vergrößern</button>')
		expect(html).not.toContain('aria-label')
	})
})
