import { describe, expect, it } from 'vitest'

import { fittedScale, framePart, movePicture, nextScale, visiblePart } from './move-picture'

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

describe('framePart', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }

	it('shows the part in the middle, with space around it', () => {
		const view = framePart({ x: 1000, y: 200, width: 200, height: 100 }, frame)

		// 1000 / (200 × 1.2) and 500 / (100 × 1.2): the smaller one is the height's.
		expect(view.scale).toBeCloseTo(4)
		expect(view.x).toBeCloseTo(-400)
		expect(view.y).toBeCloseTo(0)
	})

	it('puts it beside what lies over the left', () => {
		const part = { x: 900, y: 150, width: 200, height: 200 }
		const { x, width, ...view } = visiblePart(framePart(part, { ...frame, covered: 400 }), frame)
		const scale = area.width / width

		expect((part.x - x) * scale).toBeGreaterThan(400)
		expect((part.x + part.width - x) * scale).toBeLessThan(area.width)
		expect(view.y).toBeLessThan(part.y)
	})

	it('moves a part at the left edge out from under it, and a drag leaves it there', () => {
		const covering = { ...frame, covered: 400 }
		const view = framePart({ x: 0, y: 150, width: 200, height: 200 }, covering)
		const { x, width } = visiblePart(view, covering)

		expect(-x * (area.width / width)).toBeCloseTo(400)
		expect(movePicture(view, { by: { x: 50, y: 0 } }, covering)).toEqual(view)
	})

	it('shows the whole picture for a part that does not fit beside it', () => {
		const part = { x: 0, y: 0, width: 2000, height: 100 }

		expect(framePart(part, { ...frame, covered: 400 })).toEqual({ scale: 0.5, x: 0, y: 0 })
	})

	it('stops at the edge of the picture and at its largest scale', () => {
		const corner = framePart({ x: 0, y: 0, width: 1, height: 0 }, frame)

		expect(corner).toEqual({ scale: 4, x: 3500, y: 750 })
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
