import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { GAP_MARK } from '@/lib/schaubild'

import { LeseText } from './lese-text'

const stuecke = [
	{ text: `Am ${GAP_MARK} ` },
	{ text: 'Brunnen', keys: ['derbrunnen', 'brunnen'] },
	{ text: ' und ' },
	{ text: 'Beet', keys: ['beet'] },
]

function handleNothing() {}

function render(pointed: string[], chosen?: string) {
	const bezug = { pointed, chosen, onPoint: () => handleNothing, onSelect: handleNothing }
	return renderToStaticMarkup(<LeseText stuecke={stuecke} bezug={bezug} />)
}

describe('LeseText (issue #371)', () => {
	it('is plain text with its gaps without a tie to the picture', () => {
		const html = renderToStaticMarkup(<LeseText stuecke={stuecke} />)
		expect(html).not.toContain('<button')
		expect(html).toContain('[Lücke im Manuskript]')
		expect(html).toContain('Brunnen und Beet')
	})

	it('marks the word whose label the reader points at', () => {
		expect(render([])).not.toContain('data-pointed=')
		expect(render(['brunnen']).match(/data-pointed="true"[^>]*>[^<]*/g)).toEqual([
			expect.stringMatching(/>Brunnen$/),
		])
	})

	it('presses the word of the chosen label', () => {
		expect(render([], 'beet').match(/aria-pressed="true"[^>]*>[^<]*/g)).toEqual([
			expect.stringMatching(/>Beet$/),
		])
	})
})
