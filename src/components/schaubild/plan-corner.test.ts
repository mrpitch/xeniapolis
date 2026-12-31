import { describe, expect, it } from 'vitest'

import { planBox, planCorner } from './plan-corner'

const SHEET = { width: 1000, height: 500 }
const MIDDLE = { x: 400, y: 200, width: 200, height: 100 }
const CORNER = { x: 800, y: 400, width: 200, height: 100 }

describe('planCorner', () => {
	it('is at the top only while the bottom right corner of the sheet is in view', () => {
		expect(planCorner(MIDDLE, SHEET)).toBe('bottom')
		expect(planCorner({ ...CORNER, y: 200 }, SHEET)).toBe('bottom')
		expect(planCorner(CORNER, SHEET)).toBe('top')
		expect(planCorner({ ...CORNER, x: 850, y: 450 }, SHEET)).toBe('top')
	})
})

describe('planBox', () => {
	it('moves the plan between the corners at the same distance from the edge', () => {
		const stage = { width: 600, height: 300 }
		const below = { x: 432, y: 192, width: 160, height: 100 }
		const above = { ...below, y: 8 }

		expect(planBox(below, stage, CORNER, SHEET)).toEqual(above)
		expect(planBox(above, stage, MIDDLE, SHEET)).toEqual(below)
		expect(planBox(below, stage, MIDDLE, SHEET)).toEqual(below)
	})
})
