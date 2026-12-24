import { describe, expect, it } from 'vitest'

import { fittedScale, movePicture, nextScale } from './move-picture'

const area = { width: 1000, height: 500 }
const picture = { width: 2000, height: 500 }

describe('fittedScale', () => {
	it('shows a picture whole, whichever side is too long', () => {
		expect(fittedScale(picture, area)).toBe(0.5)
		expect(fittedScale({ width: 1000, height: 2000 }, area)).toBe(0.25)
	})

	it('never draws a small picture larger than it is', () => {
		expect(fittedScale({ width: 200, height: 120 }, area)).toBe(1)
	})
})

describe('nextScale', () => {
	it.each([
		[0.5, 'in', 0.75],
		[1, 'in', 1.5],
		[1.1, 'in', 1.5],
		[4, 'in', 4],
		[2, 'out', 1.5],
		[0.75, 'out', 0.5],
	] as const)('goes from %d %s to %d', (scale, direction, expected) => {
		expect(nextScale(scale, direction, 0.5)).toBe(expected)
	})

	it('leaves out a step too small to see', () => {
		expect(nextScale(0.24, 'in', 0.24)).toBe(0.5)
	})

	it('ends at the whole picture', () => {
		expect(nextScale(0.5, 'out', 0.3)).toBe(0.3)
		expect(nextScale(0.75, 'out', 0.48)).toBe(0.48)
	})
})

describe('movePicture', () => {
	const frame = { picture, area, fitted: 0.5 }

	it('keeps the point it zooms at in its place', () => {
		// 100px right of the middle, on a picture twice as large: that point moves 100px away.
		expect(
			movePicture({ scale: 1, x: 0, y: 0 }, { scale: 2, at: { x: 100, y: 0 } }, frame),
		).toEqual({ scale: 2, x: -100, y: 0 })
	})

	it('stops at the edges of the picture', () => {
		expect(movePicture({ scale: 1, x: 0, y: 0 }, { by: { x: 900, y: 40 } }, frame)).toEqual({
			scale: 1,
			x: 500,
			y: 0,
		})
	})

	it('goes no smaller than the whole picture and no larger than four times its size', () => {
		expect(movePicture({ scale: 1, x: 300, y: 0 }, { scale: 0.1 }, frame)).toEqual({
			scale: 0.5,
			x: 0,
			y: 0,
		})
		expect(movePicture({ scale: 1, x: 0, y: 0 }, { scale: 9 }, frame).scale).toBe(4)
	})
})
