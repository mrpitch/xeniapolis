import { describe, expect, it } from 'vitest'

import { type Box, boxOnArea } from './box'
import {
	fittedScale,
	framePart,
	isSmallestView,
	isWholeView,
	movePicture,
	nextScale,
	type PictureView,
	showPart,
	viewBetween,
	viewInArea,
	visiblePart,
	wheelFactor,
} from './move-picture'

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

	it('goes past an edge as far as the view allows, until the whole picture is back', () => {
		const view = { scale: 1, x: 560, y: 0, beyond: { x: 60, y: 0 } }
		expect(movePicture(view, { by: { x: 100, y: 0 } }, frame).x).toBe(560)
		expect(movePicture(view, { by: { x: -2000, y: 0 } }, frame).x).toBe(-500)
		expect(movePicture(view, { scale: 0.1 }, frame)).toEqual({ scale: 0.5, x: 0, y: 0 })
		// In a larger area the whole picture is back too.
		const large = { ...frame, area: { width: 4000, height: 1000 }, fitted: 2 }
		expect(movePicture(view, {}, large)).toEqual({ scale: 2, x: 0, y: 0 })
	})
})

describe('showPart', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }
	const whole = { scale: 0.5, x: 0, y: 0 }
	const part = { x: 1500, y: 200, width: 100, height: 40 }

	it('brings the part to the middle, as large as it takes to read', () => {
		const view = showPart(whole, part, 2, frame)
		expect(view).toEqual({ scale: 2, x: -1100, y: 60 })
		expect(visiblePart(view, frame)).toEqual({ x: 1300, y: 95, width: 500, height: 250 })
	})

	it('leaves a view that already shows it large enough', () => {
		const view = { scale: 2, x: -1000, y: 100 }
		expect(showPart(view, part, 2, frame)).toBe(view)
		expect(showPart(whole, part, 0.4, frame)).toBe(whole)
	})

	it('keeps a larger scale, and shows a large part whole all the same', () => {
		expect(showPart({ scale: 3, x: 0, y: 0 }, part, 2, frame).scale).toBe(3)
		expect(showPart(whole, { ...part, width: 400 }, 4, frame).scale).toBe(2)
	})

	it('keeps to the edges of the picture and to its largest scale', () => {
		const corner = { x: 1990, y: 490, width: 10, height: 10 }
		expect(showPart(whole, corner, 9, frame)).toEqual({ scale: 4, x: -3500, y: -750 })
	})

	// Where a part lies in the area, in pixels of the screen.
	function placeOf(view: PictureView, { x, y, width, height }: Box): Box {
		const visible = visiblePart(view, frame)
		return {
			x: (x - visible.x) * view.scale,
			y: (y - visible.y) * view.scale,
			width: width * view.scale,
			height: height * view.scale,
		}
	}

	const topLeft = { x: 0, y: 0, width: 100, height: 40 }
	const legend = { x: 0, y: 0, width: 300, height: 50 }

	it('moves a corner of the picture past its edge to clear what lies on the area', () => {
		const view = showPart(whole, topLeft, 2, frame, () => [legend])
		// 8px below the legend, the shorter way out.
		expect(placeOf(view, topLeft)).toEqual({ x: 0, y: 58, width: 200, height: 80 })
	})

	it('leaves the middle of the area only as far as it must', () => {
		const middle = { x: 400, y: 0, width: 200, height: 230 }
		const view = showPart(whole, part, 2, frame, () => [middle])
		expect(placeOf(view, part)).toEqual({ x: 400, y: 238, width: 200, height: 80 })
		expect(view.beyond).toBeUndefined()
	})

	it('moves a part that is in view, but covered', () => {
		const view = showPart({ scale: 2, x: 1500, y: 250 }, topLeft, 2, frame, () => [legend])
		expect(placeOf(view, topLeft).y).toBe(58)
	})

	it('moves even the whole picture, if a part of it is covered', () => {
		const large = { x: 0, y: 0, width: 400, height: 100 }
		const low = { ...frame, area: { width: 1000, height: 250 } }
		const view = showPart(whole, large, 0.5, low, () => [legend])
		expect(view).toEqual({ scale: 0.5, x: 0, y: 58, beyond: { x: 0, y: 58 } })
	})

	it('reckons with a cover that changes its place with the view', () => {
		const bottomRight = { x: 1900, y: 460, width: 100, height: 40 }
		const view = showPart(whole, bottomRight, 2, frame, (visible) => [
			{ x: 700, y: visible.y + visible.height >= 500 ? 350 : 0, width: 300, height: 150 },
		])
		const visible = visiblePart(view, frame)
		const isPlanBelow = visible.y + visible.height >= 500
		const place = placeOf(view, bottomRight)
		expect(view.scale).toBe(2)
		expect(place.x + place.width).toBeLessThanOrEqual(1000)
		expect(place.y + place.height).toBeLessThanOrEqual(500)
		const isLeftOfPlan = place.x + place.width <= 692
		expect(isLeftOfPlan || (isPlanBelow ? place.y + place.height <= 342 : place.y >= 158)).toBe(
			true,
		)
	})

	it('finds the one clear place where a cover takes either corner', () => {
		// The label and the stage of issue #367 at 390px: with the plan in both corners at once,
		// the part would fit nowhere.
		const sheet = {
			picture: { width: 960, height: 720 },
			area: { width: 390, height: 300 },
			fitted: 0.40625,
			largest: 4,
		}
		const label = { x: 282.8, y: 257.1, width: 515.2, height: 150.8 }
		function coversOf({ x, y, width, height }: Box, isWhole: boolean): Box[] {
			const isCorner = x + width > 959.5 && y + height > 719.5
			const plan = { x: 222, y: isCorner ? 8 : 169.5, width: 160, height: 122.5 }
			return [{ x: 8, y: 8, width: 120, height: 46 }, ...(isWhole ? [] : [plan])]
		}
		const view = showPart({ scale: 0.40625, x: 0, y: 0 }, label, 1.89, sheet, coversOf)
		const visible = visiblePart(view, sheet)
		const top = (label.y - visible.y) * view.scale
		const bottom = top + label.height * view.scale
		const plan = coversOf(visible, view.scale <= sheet.fitted && !view.beyond).at(1)
		expect(top).toBeGreaterThanOrEqual(62 - 0.01)
		expect(bottom).toBeLessThanOrEqual(300)
		expect(!plan || bottom <= plan.y || top >= plan.y + plan.height).toBe(true)
	})

	it('makes a part smaller that fits nowhere else', () => {
		const covers = [
			{ x: 0, y: 0, width: 1000, height: 192 },
			{ x: 0, y: 308, width: 1000, height: 192 },
		]
		const view = showPart(whole, part, 4, frame, () => covers)
		expect(view.scale).toBeCloseTo(2.5)
		expect(placeOf(view, part).y).toBeCloseTo(200)
	})

	it('shows the part as well as it can where all is covered', () => {
		const all = { x: 0, y: 0, ...area }
		expect(showPart(whole, part, 2, frame, () => [all])).toEqual({ scale: 2, x: -1100, y: 60 })
	})
})

describe('framePart', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }

	// Where a part lies in the area, in pixels of the screen.
	function placeOf(view: PictureView, part: Box): Box {
		return boxOnArea(part, visiblePart(view, frame), view.scale)
	}

	it('shows the part in the middle, with space around it', () => {
		const view = framePart({ x: 1000, y: 200, width: 200, height: 100 }, frame)

		// 1000 / (200 × 1.2) and 500 / (100 × 1.2): the smaller one is the height's.
		expect(view.scale).toBeCloseTo(4)
		expect(view.x).toBeCloseTo(-400)
		expect(view.y).toBeCloseTo(0)
	})

	it('goes beside a card or above it, whichever shows the part larger', () => {
		const card = { x: 0, y: 200, width: 400, height: 300 }
		function coversOf() {
			return [card]
		}
		const tall = { x: 900, y: 100, width: 100, height: 300 }
		const flat = { x: 600, y: 200, width: 800, height: 50 }

		expect(placeOf(framePart(tall, frame, { coversOf }), tall).x).toBeGreaterThan(400)
		const above = placeOf(framePart(flat, frame, { coversOf }), flat)
		expect(above.x).toBeLessThan(400)
		expect(above.y + above.height).toBeLessThan(200)
	})

	it('moves a part at the left edge out from under a card, and a drag leaves it there', () => {
		const part = { x: 0, y: 150, width: 200, height: 200 }
		const view = framePart(part, frame, {
			coversOf: () => [{ x: 0, y: 0, width: 400, height: 500 }],
		})

		expect(placeOf(view, part).x).toBeGreaterThan(400)
		expect(movePicture(view, { by: { x: 50, y: 0 } }, frame).x).toBeCloseTo(view.x)
	})

	it('makes the whole picture smaller to clear a card, and no zoom out makes it smaller still', () => {
		function coversOf() {
			return [{ x: 0, y: 0, width: 392, height: 500 }]
		}
		const view = framePart(undefined, frame, { coversOf })

		expect(view.scale).toBeCloseTo(0.3)
		expect(placeOf(view, { x: 0, y: 0, ...picture }).x).toBeCloseTo(400)
		expect(movePicture(view, { by: { x: 0, y: 0 } }, frame)).toEqual(view)
		expect(movePicture(view, { scale: 0.1 }, frame).scale).toBeCloseTo(0.3)
		expect(isWholeView(view, frame) && isSmallestView(view, frame)).toBe(true)
		// Enlarged a little, its edge is out of view, and it can get smaller again.
		const enlarged = movePicture(view, { scale: 0.45 }, frame)
		expect(isWholeView(enlarged, frame) || isSmallestView(enlarged, frame)).toBe(false)
		// Once it has been larger, the whole picture is back in its place.
		const larger = movePicture(view, { scale: 1 }, frame)
		expect(movePicture(larger, { scale: 0.1 }, frame)).toEqual({ scale: 0.5, x: 0, y: 0 })
	})

	it('keeps the room for a line and a tag around the part', () => {
		const room = { top: 40, side: 12 }
		const place = placeOf(framePart(undefined, frame, { room }), { x: 0, y: 0, ...picture })

		expect(place.x).toBeCloseTo(12)
		expect(place.width).toBeCloseTo(976)
	})

	it('shows the part as well as it can where all is covered', () => {
		const part = { x: 900, y: 150, width: 200, height: 200 }

		expect(framePart(part, frame, { coversOf: () => [{ x: 0, y: 0, ...area }] })).toEqual(
			framePart(part, frame),
		)
	})

	it('stops at the edge of the picture and at its largest scale', () => {
		const corner = framePart({ x: 0, y: 0, width: 1, height: 0 }, frame)

		expect(corner).toEqual({ scale: 4, x: 3500, y: 750 })
	})
})

describe('viewBetween', () => {
	const frame = { picture, area, fitted: 0.5, largest: 4 }
	const whole = { scale: 0.5, x: 0, y: 0 }
	const close = { scale: 2, x: -1000, y: 100 }

	it('starts at one view and ends at the other', () => {
		expect(viewBetween(whole, close, 0, frame)).toMatchObject(whole)
		expect(viewBetween(whole, close, 1, frame)).toMatchObject(close)
	})

	it('has grown by the same factor in each half', () => {
		expect(viewBetween(whole, close, 0.5, frame).scale).toBeCloseTo(1)
	})

	it('goes straight from one part to the next at the same scale', () => {
		const next = { scale: 2, x: -500, y: 0 }
		expect(viewBetween(close, next, 0.5, frame)).toMatchObject({ scale: 2, x: -750, y: 50 })
	})

	it('can be stopped anywhere without a jump', () => {
		const card = framePart(undefined, frame, {
			coversOf: () => [{ x: 0, y: 0, width: 392, height: 500 }],
		})
		for (const progress of [0.1, 0.4, 0.8]) {
			const view = viewBetween(card, close, progress, frame)
			expect(movePicture(view, { by: { x: 0, y: 0 } }, frame)).toEqual(view)
		}
	})
})

describe('viewInArea', () => {
	it('keeps the picture at its place from the top left', () => {
		const frame = { picture, area, fitted: 0.5, largest: 4 }
		const lower = { ...frame, area: { width: 1000, height: 300 } }
		const view = { scale: 2, x: -1000, y: 100 }
		const before = visiblePart(view, frame)

		expect(visiblePart(viewInArea(view, area, lower), lower)).toMatchObject({
			x: before.x,
			y: before.y,
		})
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

describe('wheelFactor', () => {
	const PIXEL = 0
	const LINE = 1

	it('takes a notch of a mouse wheel the same with and without Ctrl', () => {
		for (const [deltaY, deltaMode] of [
			[-120, PIXEL],
			[-66, PIXEL],
			[-3, LINE],
		]) {
			const notch = wheelFactor({ deltaY, deltaMode, ctrlKey: false })
			expect(wheelFactor({ deltaY, deltaMode, ctrlKey: true })).toBe(notch)
			expect(notch).toBeLessThan(1.4)
		}
	})

	it('takes the small steps of a pinch as four times as much', () => {
		const pinch = wheelFactor({ deltaY: -10, deltaMode: PIXEL, ctrlKey: true })
		expect(pinch).toBeCloseTo(wheelFactor({ deltaY: -40, deltaMode: PIXEL, ctrlKey: false }))
	})
})
