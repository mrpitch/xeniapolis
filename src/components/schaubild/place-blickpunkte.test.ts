import { describe, expect, it } from 'vitest'

import { placeBlickpunkte } from './place-blickpunkte'

// The size of a number on the screen.
const size = { width: 28, height: 28 }
const SHEET = { width: 1000, height: 500 }
// The stage shows the sheet at twice its size, from 100px left of it and 50px above it.
const VISIBLE = { x: -100, y: -50, width: 1200, height: 600 }

describe('placeBlickpunkte', () => {
	it('puts the frame around the part and the number on its top left corner', () => {
		const framed = { x: 100, y: 100, width: 50, height: 20 }

		expect(placeBlickpunkte({ framed, mark: framed }, undefined, SHEET, VISIBLE, 2)).toEqual({
			frame: { x: 394, y: 294, width: 112, height: 52 },
			current: [{ x: 394, y: 266, ...size }],
			next: undefined,
		})
	})

	it('frames the whole sheet for one without a part, with its number at its mark too', () => {
		const { frame, current } = placeBlickpunkte(
			{ mark: { x: 300, y: 200 } },
			undefined,
			SHEET,
			VISIBLE,
			2,
		)

		expect(frame).toEqual({ x: 194, y: 94, width: 2012, height: 1012 })
		expect(current).toEqual([
			{ x: 194, y: 66, ...size },
			{ x: 800, y: 472, ...size },
		])
	})

	it('marks the next one, and the corner of the sheet for one without a mark', () => {
		const now = { framed: { x: 500, y: 300, width: 50, height: 20 } }

		expect(placeBlickpunkte(now, { mark: { x: 300, y: 200 } }, SHEET, VISIBLE, 2).next).toEqual({
			x: 800,
			y: 472,
			...size,
		})
		expect(placeBlickpunkte(now, {}, SHEET, VISIBLE, 2).next).toEqual({ x: 200, y: 72, ...size })
	})

	it('moves the next number off the current one', () => {
		const mark = { x: 300, y: 200 }

		expect(placeBlickpunkte({ mark }, { mark }, SHEET, VISIBLE, 2).next).toEqual({
			x: 800,
			y: 500,
			...size,
		})
	})

	it('keeps the next number at the edge while its mark is out of view, clear of a card', () => {
		const visible = { x: 0, y: 0, width: 100, height: 50 }
		const next = { mark: { x: 300, y: 20 } }

		expect(placeBlickpunkte({}, next, SHEET, visible, 8).next).toMatchObject({ x: 764, y: 132 })
		const card = { x: 700, y: 100, width: 100, height: 100 }
		expect(placeBlickpunkte({}, next, SHEET, visible, 8, [card]).next).toMatchObject({ y: 200 })
	})
})
