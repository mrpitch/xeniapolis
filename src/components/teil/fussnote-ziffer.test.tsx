import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FussnoteZiffer } from '@/components/teil/fussnote-ziffer'

describe('FussnoteZiffer', () => {
	it('writes no digit into the text, where the search would add it to a heading', () => {
		expect(renderToStaticMarkup(<FussnoteZiffer nummer={5}>Der Text.</FussnoteZiffer>)).toMatch(
			/^<a[^>]*data-nummer="5"[^>]*><\/a>$/,
		)
	})

	it('is a link to the list in the exported page, where the text stands only once', () => {
		const html = renderToStaticMarkup(<FussnoteZiffer nummer={5}>Der Text.</FussnoteZiffer>)

		expect(html).not.toContain('Der Text.')
		expect(html).toContain('href="#fussnote_5"')
		expect(html).toContain('aria-label="Fußnote 5"')
	})
})
