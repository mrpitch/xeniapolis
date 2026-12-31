import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { Lesekarte } from './lesekarte'

it('is a named part of the page that the search leaves out', () => {
	const html = renderToStaticMarkup(<Lesekarte>Text</Lesekarte>)

	expect(html).toMatch(/^<aside [^>]*aria-label="Lesekarte"/)
	expect(html).toContain('data-pagefind-ignore=""')
	expect(html).toContain('>Text</div></aside>')
})
