import type { Blickpunkt } from '@/lib/content'
import { type Box, boxOnArea, type Point, type Room, type Size } from '@/lib/picture-zoom'

import { placeTags } from './place-tags'

// The size of a number (`size-7` in blickpunkt-nummer.tsx), in pixels of the screen.
const NUMMER_SIZE: Size = { width: 28, height: 28 }

// How far the frame reaches past the part it surrounds, with its line, and how wide the ring
// around it is, in pixels of the screen (blickpunkt-marken.tsx).
const FRAME_REACH = 6
const FRAME_RING = 2

// The space between the edge of the stage and the next number, if that waits there.
const EDGE_GAP = 8

// What the stage leaves free around a framed part, so that the frame and its number are in view.
const FRAME_ROOM: Room = {
	side: FRAME_REACH + FRAME_RING,
	top: FRAME_REACH + FRAME_RING + NUMMER_SIZE.height,
}

interface BlickpunktPlaces {
	// Around what the current Blickpunkt speaks of.
	readonly frame: Box
	// Its number: on the frame, and at its mark if it frames the whole sheet.
	readonly current: readonly Box[]
	// The number of the next one, at its mark or on the way there.
	readonly next?: Box
}

type BlickpunktPart = Pick<Blickpunkt, 'framed' | 'mark'>

// Where the frame and the numbers of a Lesegang stand on the stage, in pixels of the screen. None
// covers another. The next number waits at the edge of the stage while its mark is out of view;
// the current ones are gone with their place.
function placeBlickpunkte(
	{ framed, mark }: BlickpunktPart,
	next: BlickpunktPart | undefined,
	sheet: Size,
	visible: Box,
	scale: number,
	// What lies on the stage and would hide the next number.
	covers: readonly Box[] = [],
): BlickpunktPlaces {
	const part = boxOnArea(framed ?? { x: 0, y: 0, ...sheet }, visible, scale)
	const frame = {
		x: part.x - FRAME_REACH,
		y: part.y - FRAME_REACH,
		width: part.width + 2 * FRAME_REACH,
		height: part.height + 2 * FRAME_REACH,
	}

	const area = { width: visible.width * scale, height: visible.height * scale }

	function boxAt(point: Point): Box {
		return { ...boxOnArea({ ...point, width: 0, height: 0 }, visible, scale), width: 1, height: 1 }
	}

	// The place itself, or the nearest one at the edge of the stage.
	function boxInArea({ x, y, ...size }: Box): Box {
		const right = area.width - NUMMER_SIZE.width - EDGE_GAP
		return {
			...size,
			x: Math.max(EDGE_GAP, Math.min(x, right)),
			y: Math.max(EDGE_GAP + NUMMER_SIZE.height, Math.min(y, area.height - EDGE_GAP)),
		}
	}

	function place(boxes: readonly Box[], keepClear: readonly Box[]): Box[] {
		return placeTags(boxes, area, NUMMER_SIZE, keepClear)
			.filter((point) => point !== undefined)
			.map((point) => ({ ...point, ...NUMMER_SIZE }))
	}

	const current = place([frame, ...(!framed && mark ? [boxAt(mark)] : [])], [])
	// Without a mark it speaks of the whole sheet, which begins at its corner.
	const nextBoxes = next ? [boxInArea(boxAt(next.mark ?? { x: 0, y: 0 }))] : []
	return { frame, current, next: place(nextBoxes, [...current, ...covers]).at(0) }
}

export { type BlickpunktPlaces, FRAME_ROOM, placeBlickpunkte }
