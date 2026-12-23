import { describe, expect, it } from 'vitest'

import { renderBody, visibleText } from '@/components/teil/__fixtures__/render-body'

describe('Bruch', () => {
	it('reads as a division where the line between the two parts is not seen', () => {
		const html = renderBody(
			'<Formel>\n1 + <Bruch zaehler="Optionen (A) – Druck (P)" nenner="Optionen (A) + Druck (P)" />\n</Formel>\n',
		)

		expect(visibleText(html)).toBe(
			'1 + ( Optionen (A) – Druck (P) ) / ( Optionen (A) + Druck (P) )',
		)
	})
})
