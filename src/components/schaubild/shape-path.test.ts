import { describe, expect, it } from 'vitest'

import { shapePath } from './shape-path'

describe('shapePath', () => {
	it('draws a form in its box', () => {
		expect(shapePath('rect', 20, 10)).toBe('M0,0H20V10H0Z')
		expect(shapePath('triangle', 20, 10)).toBe('M10,0L20,10H0Z')
	})

	it("follows the author's adjust value, measured by the shorter side", () => {
		expect(shapePath('frame', 20, 10, 0.1)).toBe('M0,0H20V10H0ZM1,1V9H19V1Z')
		expect(shapePath('trapezoid', 20, 10, 0.4)).toBe('M4,0H16L20,10H0Z')
		expect(shapePath('homePlate', 20, 10, 0.2)).toBe('M0,0H18L20,5L18,10H0Z')
		expect(shapePath('foldedCorner', 20, 10, 0.2)).toBe('M0,0H20V8L18,10H0Z')
	})

	it('has none for a form it does not know', () => {
		expect(shapePath('blockArc', 20, 10)).toBeUndefined()
		expect(shapePath('toString', 20, 10)).toBeUndefined()
	})
})
