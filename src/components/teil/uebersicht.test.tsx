import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Uebersicht', () => {
	it("folds the author's overview away, with all of its text", () => {
		const html = renderBody(
			'<Uebersicht>\n**4.4 Mega-Scenarien**\n\nVergleich und Schlußfolgerungen\n</Uebersicht>\n',
		)

		expect(html).toMatch(/^<details(?![^>]*\sopen)/)
		expect(html).toMatch(/<summary data-pagefind-ignore=""[^>]*>Übersicht des Autors/)
		expect(visibleText(html)).toBe(
			'Übersicht des Autors 4.4 Mega-Scenarien Vergleich und Schlußfolgerungen',
		)
	})
})
