import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { evaluateBody } from '@/components/teil/__fixtures__/render-body'
import { fussnotenOf } from '@/components/teil/fussnoten-of'

const BODY =
	'Eins<Fussnote>Die *erste*.</Fussnote> und zwei<Fussnote>Die zweite.</Fussnote>.\n\n<Matrix>\n<tr><td>Netz<Fussnote>Die dritte.</Fussnote></td></tr>\n</Matrix>\n'

describe('fussnotenOf', () => {
	it('numbers the footnotes in the order of the text, one in a Matrix too', () => {
		const html = renderToStaticMarkup(fussnotenOf(evaluateBody(BODY)).body)

		expect([...html.matchAll(/aria-label="(Fußnote \d)"/g)].map(([, label]) => label)).toEqual([
			'Fußnote 1',
			'Fußnote 2',
			'Fußnote 3',
		])
		expect(html).toMatch(/Netz<sup[^>]*id="fussnote_3_ziffer"/)
	})

	it('hands out their texts with the markup in them', () => {
		const { fussnoten } = fussnotenOf(evaluateBody(BODY))

		expect(fussnoten.map(({ nummer, text }) => [nummer, renderToStaticMarkup(text)])).toEqual([
			[1, 'Die <em>erste</em>.'],
			[2, 'Die zweite.'],
			[3, 'Die dritte.'],
		])
	})
})
