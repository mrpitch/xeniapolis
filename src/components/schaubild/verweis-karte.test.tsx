import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { VerweisKarte } from './verweis-karte'

it('is a named part of the page that the search leaves out', () => {
	const html = renderToStaticMarkup(<VerweisKarte>Text</VerweisKarte>)

	expect(html).toMatch(/^<aside [^>]*aria-label="Lesekarte"/)
	expect(html).toContain('data-pagefind-ignore=""')
	expect(html).toContain('>Text</div></aside>')
})
