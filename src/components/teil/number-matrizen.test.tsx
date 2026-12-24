import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { evaluateBody } from '@/components/teil/__fixtures__/render-body'
import { numberMatrizen } from '@/components/teil/number-matrizen'

const ROW = '<tr><td>Eins</td></tr>'

describe('numberMatrizen', () => {
	it('gives every Matrix without a title a name of its own, one in a box too', () => {
		const body = `<Matrix>\n${ROW}\n</Matrix>\n\n<Matrix titel="Die Tabelle">\n${ROW}\n</Matrix>\n\n<Kasten>\n<Matrix>\n${ROW}\n</Matrix>\n</Kasten>\n`
		const html = renderToStaticMarkup(numberMatrizen(evaluateBody(body)))

		expect(
			[...html.matchAll(/role="region" aria-label="([^"]+)"/g)].map(([, name]) => name),
		).toEqual(['Tabelle ohne Titel 1', 'Die Tabelle', 'Tabelle ohne Titel 2'])
	})
})
