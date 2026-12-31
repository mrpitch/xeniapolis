import { describe, expect, it } from 'vitest'

import { buildContentGraph, REAL_CONTENT_DIR } from '@/lib/content'

import { type Box, boxOnArea, overlaps } from './box'
import { fittedScale, framePart, visiblePart } from './move-picture'

const schaubild = buildContentGraph(REAL_CONTENT_DIR, { development: true }).schaubilder.find(
	({ id }) => id.endsWith('/abbildung-5-3-zukunfts-querung-suche-und-neu-orientierung'),
)
const sheet = { width: schaubild?.scene.width ?? 0, height: schaubild?.scene.height ?? 0 }
// The whole sheet where a Blickpunkt frames nothing.
const FRAMED = (schaubild?.lesegang?.blickpunkte ?? []).map(({ framed }) => framed)

// The room for the frame and its number (place-blickpunkte.ts).
const room = { side: 8, top: 36 }
const legend = { x: 8, y: 8, width: 99, height: 38 }

// Stages as they are in the browser with the legend, the card and the plan on them. On the narrow one the
// card stands below the stage. The last card holds the sentences of the Werk too.
const STAGES: [string, Box, Box[]][] = [
	['390 × 844', { x: 0, y: 0, width: 390, height: 192 }, [{ ...legend, height: 46 }]],
	[
		'1024 × 768',
		{ x: 0, y: 0, width: 788, height: 453 },
		[legend, { x: 8, y: 197, width: 378, height: 248 }, { x: 610, y: 346, width: 170, height: 99 }],
	],
	[
		'1440 × 900',
		{ x: 0, y: 0, width: 1204, height: 633 },
		[
			legend,
			{ x: 8, y: 377, width: 586, height: 248 },
			{ x: 1026, y: 526, width: 170, height: 99 },
		],
	],
	[
		'1440 × 900, with the sentences',
		{ x: 0, y: 0, width: 1204, height: 633 },
		[
			legend,
			{ x: 8, y: 245, width: 586, height: 380 },
			{ x: 1026, y: 526, width: 170, height: 99 },
		],
	],
]

describe('a Blickpunkt of Abbildung 5-3 (issue #369)', () => {
	it.each(STAGES)('has its framed part in view, clear of the card, at %s', (_size, area, cards) => {
		const frame = { picture: sheet, area, fitted: fittedScale(sheet, area), largest: 100 }

		expect(FRAMED).not.toHaveLength(0)
		for (const framed of FRAMED) {
			const view = framePart(framed, frame, { coversOf: () => cards, room })
			const part = framed ?? { x: 0, y: 0, ...sheet }
			const place = boxOnArea(part, visiblePart(view, frame), view.scale)

			expect(place.x).toBeGreaterThanOrEqual(0)
			expect(place.y).toBeGreaterThanOrEqual(0)
			expect(place.x + place.width).toBeLessThanOrEqual(area.width)
			expect(place.y + place.height).toBeLessThanOrEqual(area.height)
			expect(cards.some((item) => overlaps(place, item))).toBe(false)
			// Large enough to be worth the way there.
			expect(place.width).toBeGreaterThan(area.width / 5)
		}
	})
})
