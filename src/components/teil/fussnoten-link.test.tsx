import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { FussnotenLink } from '@/components/teil/fussnoten-link'

describe('FussnotenLink', () => {
	it('links to a place on the page, so it works without JavaScript', () => {
		expect(renderToStaticMarkup(<FussnotenLink zielId="fussnote_1">1</FussnotenLink>)).toContain(
			'href="#fussnote_1"',
		)
	})
})
