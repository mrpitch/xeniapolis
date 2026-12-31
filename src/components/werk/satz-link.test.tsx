import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { SatzLink } from './satz-link'

it('links to a sentence with the text fragment in the address', () => {
	const html = renderToStaticMarkup(<SatzLink href="#ort:~:text=Der%20Satz">Im Werk</SatzLink>)

	expect(html).toMatch(/^<a [^>]*href="#ort:~:text=Der%20Satz"[^>]*>Im Werk<svg/)
})
