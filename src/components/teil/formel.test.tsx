import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Formel', () => {
	it('keeps every line of the formula as written', () => {
		const html = renderBody(
			'<Formel>\nVitalität x Zukunftsfähigkeit (VF) =\n\nabgekürzt VF = 1 + ((A-P) /(A+P)) = 2A/(A+P)\n</Formel>\n',
		)

		expect(visibleText(html)).toBe(
			'Vitalität x Zukunftsfähigkeit (VF) = abgekürzt VF = 1 + ((A-P) /(A+P)) = 2A/(A+P)',
		)
	})
})
