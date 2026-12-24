import { describe, expect, it } from 'vitest'

import { renderBody } from '@/components/teil/__fixtures__/render-body'

// Which of the two forms shows depends on the place, which CSS decides:
// e2e/fixture-build/textbausteine.spec.ts looks at that.
describe('Luecke', () => {
	it('carries the mark for a line of text and the note for a place of its own', () => {
		const html = renderBody('Der Satz <Luecke /> bricht ab.\n')

		expect(html).toContain('[Lücke im Manuskript]')
		expect(html).toContain('Hier fehlt Text in der Vorlage.')
	})

	it('stays out of the search index, since it is no text of the source', () => {
		expect(renderBody('<Luecke />\n')).toMatch(/^<span[^>]*data-pagefind-ignore/)
	})
})
