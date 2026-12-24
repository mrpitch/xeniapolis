import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Fussnote } from '@/components/teil/fussnote'

// The popover: e2e/fixture-build/fussnoten.spec.ts.
describe('Fussnote', () => {
	it('is a place to come back to that stays out of the search index', () => {
		const html = renderToStaticMarkup(<Fussnote nummer={5}>Der Text.</Fussnote>)

		expect(html).toMatch(/^<sup[^>]*id="fussnote_5_ziffer"/)
		expect(html).toMatch(/^<sup[^>]*data-pagefind-ignore/)
	})

	it('fails without a number, since no list would show its text', () => {
		expect(() => renderToStaticMarkup(<Fussnote>Der Text.</Fussnote>)).toThrow(/list of a Teil/)
	})
})
