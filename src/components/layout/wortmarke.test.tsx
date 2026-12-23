import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Wortmarke } from './wortmarke'

const brand = { name: 'Xeniapolis', tagline: 'Ein Stadtführer' }

describe('Wortmarke', () => {
	it('links to the homeUrl and shows the site name and tagline', () => {
		const html = renderToStaticMarkup(<Wortmarke {...brand} homeUrl="/" />)

		expect(html).toContain('href="/"')
		expect(html).toContain(brand.name)
		expect(html).toContain(brand.tagline)
		expect(html).toContain('data-slot="wortmarke"')
		expect(html).toContain('data-slot="logo-marke"')
	})

	it('omits the tagline when it gets none (outside the Stränge, in the Rundgang-Leiste)', () => {
		const html = renderToStaticMarkup(<Wortmarke name={brand.name} homeUrl="/" />)

		expect(html).toContain(brand.name)
		expect(html).not.toContain(brand.tagline)
	})
})
