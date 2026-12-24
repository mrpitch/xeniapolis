import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ZustandVermerk } from './zustand-vermerk'

function render(zustand: 'vollstaendig' | 'luecke' | 'nicht-eingearbeitet', gapCount = 0) {
	return renderToStaticMarkup(<ZustandVermerk teil={{ zustand, gapCount }} werkUrl="/werk" />)
}

describe('ZustandVermerk', () => {
	it('says that a Teil is not worked in and links its Werk', () => {
		const html = render('nicht-eingearbeitet')

		expect(html).toContain('>Nicht eingearbeitet</span>')
		expect(html).toContain('nicht in die Reihe der Teile eingearbeitet.')
		expect(html).toMatch(/<a [^>]*href="\/werk"[^>]*>Zum Werk</)
		expect(html).toContain('data-pagefind-ignore=""')
	})

	it('leaves a gap to its mark in the text, and names one without a mark', () => {
		expect(render('luecke', 2)).toBe('')
		expect(render('luecke')).toContain('In diesem Teil fehlt Text.')
	})

	it('says nothing about a complete manuscript', () => {
		expect(render('vollstaendig')).toBe('')
	})
})
