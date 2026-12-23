import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BaumTeilZeile } from './baum-teil-zeile'

const teil = {
	id: 'werk/teil',
	url: '/werk/teil',
	title: 'Ein Teil',
	number: 'II',
	isAnhang: false,
	ueberschriften: [{ id: 'eins', title: 'Eins', unterueberschriften: [] }],
}

// Opening and closing: e2e/fixture-build/leseseite.spec.ts.
describe('BaumTeilZeile', () => {
	it('starts open for the current Teil', () => {
		const html = renderToStaticMarkup(
			<BaumTeilZeile teil={teil} isCurrent currentUeberschriftId="eins" />,
		)

		expect(html).toContain('aria-current="page"')
		expect(html).toContain('aria-expanded="true"')
		expect(html).toContain('href="/werk/teil#eins"')
	})

	it('starts closed for another Teil, whose title stays a link', () => {
		const html = renderToStaticMarkup(<BaumTeilZeile teil={teil} isCurrent={false} />)

		expect(html).toContain('href="/werk/teil"')
		expect(html).toContain('aria-expanded="false"')
		expect(html).toContain('aria-label="Überschriften von Ein Teil"')
		expect(html).not.toContain('Eins')
	})

	it('has no switch without chapters', () => {
		const html = renderToStaticMarkup(
			<BaumTeilZeile teil={{ ...teil, ueberschriften: [] }} isCurrent={false} />,
		)

		expect(html).not.toContain('<button')
	})
})
