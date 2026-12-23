import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BaumTeilZeile } from './baum-teil-zeile'

const teil = {
	id: 'werk/teil',
	url: '/werk/teil',
	title: 'Ein Teil',
	number: 'II',
	isAnhang: false,
	kapitel: [{ id: 'eins', title: 'Eins', unterkapitel: [] }],
}

// Opening and closing: e2e/fixture-build/leseseite.spec.ts.
describe('BaumTeilZeile', () => {
	it('starts open for the current Teil', () => {
		const html = renderToStaticMarkup(
			<BaumTeilZeile teil={teil} isCurrent currentKapitelId="eins" />,
		)

		expect(html).toContain('aria-current="page"')
		expect(html).toContain('aria-expanded="true"')
		expect(html).toContain('href="/werk/teil#eins"')
	})

	it('starts closed for another Teil, whose title stays a link', () => {
		const html = renderToStaticMarkup(<BaumTeilZeile teil={teil} isCurrent={false} />)

		expect(html).toContain('href="/werk/teil"')
		expect(html).toContain('aria-expanded="false"')
		expect(html).toContain('aria-label="Kapitel von Ein Teil"')
		expect(html).not.toContain('Eins')
	})

	it('has no switch without chapters', () => {
		const html = renderToStaticMarkup(
			<BaumTeilZeile teil={{ ...teil, kapitel: [] }} isCurrent={false} />,
		)

		expect(html).not.toContain('<button')
	})
})
