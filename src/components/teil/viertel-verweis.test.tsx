import { describe, expect, it } from 'vitest'

import { renderBody } from '@/components/teil/__fixtures__/render-body'

// The component reads the graph itself, so these IDs are of real Viertel.
describe('ViertelVerweis', () => {
	it('links to the Viertel it names, outside the search index', () => {
		const html = renderBody('<ViertelVerweis id="wissensstadt/stadt/annaeherung" />\n')

		expect(html).toMatch(/^<a[^>]*data-pagefind-ignore/)
		expect(html).toContain('href="/wissensstadt/stadt/annaeherung"')
		expect(html).toContain('Zum Viertel Annäherung')
	})

	it('throws naming the ID when given an unknown Viertel', () => {
		expect(() => renderBody('<ViertelVerweis id="wissensstadt/stadt/fehlt" />\n')).toThrow(
			/wissensstadt\/stadt\/fehlt/,
		)
	})
})
