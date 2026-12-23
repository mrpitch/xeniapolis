import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'

import { WerkLink } from './werk-link'

it('links its text, followed by the arrow', () => {
	const html = renderToStaticMarkup(<WerkLink href="#anker">Zum Werk</WerkLink>)

	expect(html).toMatch(/^<a [^>]*href="\#anker"[^>]*>Zum Werk<svg/)
})
