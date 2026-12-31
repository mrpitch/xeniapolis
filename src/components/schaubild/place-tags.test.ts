import { describe, expect, it } from 'vitest'

import { placeTags } from './place-tags'

const AREA = { width: 400, height: 300 }
const TAG = { width: 48, height: 28 }

function box(x: number, y: number) {
	return { x, y, width: 60, height: 40 }
}

describe('placeTags', () => {
	it('puts a tag above the top left corner of its box', () => {
		expect(placeTags([box(100, 100)], AREA, TAG)).toEqual([{ x: 100, y: 72 }])
	})

	it('keeps a tag inside the area, also of a box larger than it', () => {
		const large = { x: -500, y: -500, width: 2000, height: 2000 }

		expect(placeTags([box(380, 10)], AREA, TAG)).toEqual([{ x: 352, y: 0 }])
		expect(placeTags([large], AREA, TAG)).toEqual([{ x: 0, y: 0 }])
	})

	it('has none for a box outside the area', () => {
		expect(placeTags([box(-61, 100), box(100, 301)], AREA, TAG)).toEqual([undefined, undefined])
	})

	it('moves a tag below those it would cover', () => {
		const places = placeTags([box(100, 100), box(110, 130), box(120, 105)], AREA, TAG)

		expect(places).toEqual([
			{ x: 100, y: 72 },
			{ x: 110, y: 102 },
			{ x: 120, y: 130 },
		])
	})

	it('moves a tag above the others where there is no room below', () => {
		const places = placeTags([box(100, 299), box(110, 290)], AREA, TAG)

		expect(places).toEqual([
			{ x: 100, y: 271 },
			{ x: 110, y: 243 },
		])
	})

	it('moves a tag past a label that has to stay in sight, and past the tags it meets there', () => {
		const label = { x: 90, y: 60, width: 200, height: 50 }
		const low = { ...label, y: 240 }

		expect(placeTags([box(100, 100), box(110, 130)], AREA, TAG, [label])).toEqual([
			{ x: 100, y: 110 },
			{ x: 110, y: 138 },
		])
		expect(placeTags([box(100, 280)], AREA, TAG, [low])).toEqual([{ x: 100, y: 212 }])
	})

	it('keeps every tag inside an area too small for all of them', () => {
		const small = { width: 60, height: 40 }

		for (const place of placeTags([box(0, 0), box(5, 5), box(9, 9)], small, TAG)) {
			expect(place?.y).toBeGreaterThanOrEqual(0)
			expect(place?.y).toBeLessThanOrEqual(12)
		}
	})
})
