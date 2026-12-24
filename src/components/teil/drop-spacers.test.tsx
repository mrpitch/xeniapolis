import { describe, expect, it } from 'vitest'

import { renderBody } from '@/components/teil/__fixtures__/render-body'

function rows(body: string) {
	return renderBody(`<Matrix>\n${body}\n</Matrix>\n`).match(/<tbody>([\s\S]*)<\/tbody>/)?.[1]
}

describe('dropSpacers', () => {
	it('keeps the place of an empty cell that starts in a dropped row', () => {
		expect(
			rows(
				'<tr><td rowSpan={2}></td><td></td></tr>\n<tr><td>B</td></tr>\n<tr><td>X</td><td>Y</td></tr>',
			),
		).toBe('<tr><td></td><td>B</td></tr><tr><td>X</td><td>Y</td></tr>')
	})

	it('reads a span written as text', () => {
		expect(rows('<tr><td colSpan="2">Breit</td></tr>\n<tr><td>X</td><td>Y</td></tr>')).toBe(
			'<tr><td colSpan="2">Breit</td></tr><tr><td>X</td><td>Y</td></tr>',
		)
	})

	it('leaves a table alone that holds more than rows', () => {
		expect(rows('<tr><td></td></tr>\n<caption>Unten</caption>')).toContain('Unten')
	})
})
