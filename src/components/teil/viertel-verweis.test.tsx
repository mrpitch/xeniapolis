import { describe, expect, it } from 'vitest'

import { renderBody } from '@/components/teil/__fixtures__/render-body'

// The component reads the graph itself, so these IDs are of real Viertel. The first render
// builds the graph of the whole real content, which grows with it and can pass Vitest's
// 5 s on a busy machine.
describe('ViertelVerweis', { timeout: 30_000 }, () => {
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
