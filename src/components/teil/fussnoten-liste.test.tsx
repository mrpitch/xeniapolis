import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { visibleText } from '@/components/teil/__fixtures__/render-body'
import { FussnotenListe } from '@/components/teil/fussnoten-liste'

describe('FussnotenListe', () => {
	it('lists each footnote with its number, its text and a link back', () => {
		const html = renderToStaticMarkup(
			<FussnotenListe
				fussnoten={[
					{ nummer: 1, text: 'Die erste.' },
					{ nummer: 2, text: <em>Die zweite.</em> },
				]}
			/>,
		)

		expect(visibleText(html)).toBe(
			'Fußnoten 1 Die erste. Zurück zum Text 2 Die zweite. Zurück zum Text',
		)
		expect(html).toMatch(/<li[^>]*id="fussnote_2"/)
		expect(html).toContain('href="#fussnote_2_ziffer"')
	})
})
