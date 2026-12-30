import { describe, expect, it } from 'vitest'

import { fittedScale, movePicture, nextScale, visiblePart } from './move-picture'

const area = { width: 1000, height: 500 }
const picture = { width: 2000, height: 500 }

describe('fittedScale', () => {
	it('shows a picture whole, whichever side is too long', () => {
		expect(fittedScale(picture, area)).toBe(0.5)
		expect(fittedScale({ width: 1000, height: 2000 }, area)).toBe(0.25)
	})

	it('fills the area with a small one', () => {
		expect(fittedScale({ width: 200, height: 125 }, area)).toBe(4)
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
		expect(nextScale(scale, direction, { fitted: 0.5, largest: 4 })).toBe(expected)
	})

	it('leaves out a step too small to see', () => {
		expect(nextScale(0.24, 'in', { fitted: 0.24, largest: 4 })).toBe(0.5)
	})

	it('ends at the whole picture', () => {
		expect(nextScale(0.5, 'out', { fitted: 0.3, largest: 4 })).toBe(0.3)
		expect(nextScale(0.75, 'out', { fitted: 0.48, largest: 4 })).toBe(0.48)
	})

	it('goes on past four times the size where the picture allows it', () => {
		const range = { fitted: 0.5, largest: 100 }
		expect(nextScale(4, 'in', range)).toBe(6)
		expect(nextScale(6, 'in', range)).toBe(8)
		expect(nextScale(96, 'in', range)).toBe(100)
		expect(nextScale(100, 'out', range)).toBe(64)
	})
})

describe('movePicture', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }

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

	it('goes no smaller than the whole picture and no larger than its largest scale', () => {
		expect(movePicture({ scale: 1, x: 300, y: 0 }, { scale: 0.1 }, frame)).toEqual({
			scale: 0.5,
			x: 0,
			y: 0,
		})
		expect(movePicture({ scale: 1, x: 0, y: 0 }, { scale: 9 }, frame).scale).toBe(4)
	})
})

describe('visiblePart', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }

	it('is the whole picture with the space around it when it is fitted', () => {
		expect(visiblePart({ scale: 0.5, x: 0, y: 0 }, frame)).toEqual({
			x: 0,
			y: -250,
			width: 2000,
			height: 1000,
		})
	})

	it('is the part under the area when it is enlarged and moved', () => {
		// At twice its size, moved by 200px to the right: the area shows 100px further left.
		expect(visiblePart({ scale: 2, x: 200, y: 0 }, frame)).toEqual({
			x: 650,
			y: 125,
			width: 500,
			height: 250,
		})
	})
})
