import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SearchExcerpt } from './search-excerpt'

describe('SearchExcerpt', () => {
	it("renders Pagefind's excerpt with its <mark> intact", () => {
		const html = renderToStaticMarkup(<SearchExcerpt html="Ein <mark>Treffer</mark>." />)

		expect(html).toContain('Ein <mark>Treffer</mark>.')
	})
})
