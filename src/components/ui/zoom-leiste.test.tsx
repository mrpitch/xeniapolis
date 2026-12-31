import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ZoomLeiste } from './zoom-leiste'

const WHOLE = {
	zoom: vi.fn(),
	fit: vi.fn(),
	scale: 0.5,
	isFitted: true,
	isSmallest: true,
	isLargest: false,
}

describe('ZoomLeiste', () => {
	it('says that the whole picture is in view instead of its scale', () => {
		const html = renderToStaticMarkup(<ZoomLeiste pictureZoom={WHOLE} />)

		expect(html).toMatch(/<output[^>]*>Eingepasst<\/output>/)
		expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-label="Verkleinern"/)
		expect(html).not.toContain('Einpassen')
	})

	it('shows the scale of an enlarged picture in percent, and the way back in one step', () => {
		const enlarged = { ...WHOLE, scale: 12.345, isFitted: false, isSmallest: false }
		const html = renderToStaticMarkup(<ZoomLeiste pictureZoom={enlarged} hasFit />)

		expect(html).toMatch(/<output[^>]*>1\.235\u00a0%<\/output>/)
		expect(html).toMatch(/<span[^>]*>Einpassen<\/span><\/button>/)
	})

	it('leads from a whole picture beside a card to one that fills the area, and no smaller', () => {
		const beside = { ...WHOLE, scale: 0.4, isFitted: false }
		const html = renderToStaticMarkup(<ZoomLeiste pictureZoom={beside} hasFit />)

		expect(html).toMatch(/<button[^>]*aria-disabled="true"[^>]*aria-label="Verkleinern"/)
		expect(html).not.toMatch(/<button[^>]*aria-disabled="true"[^>]*>(?:(?!<\/button>).)*Einpassen/)
	})
})
