import type { Point, Size } from '@/lib/picture-zoom'

function overlap(a: Point, b: Point, { width, height }: Size): boolean {
	return Math.abs(a.x - b.x) < width && Math.abs(a.y - b.y) < height
}

// The place of a tag moved past all it would cover, downwards (1) or upwards (-1).
function movePast(place: Point, placed: readonly Point[], tag: Size, direction: 1 | -1): Point {
	let { y } = place
	// In the order it meets them, so a tag moved past one is then checked against the next.
	for (const other of placed.toSorted((a, b) => (a.y - b.y) * direction)) {
		if (overlap({ x: place.x, y }, other, tag)) y = other.y + tag.height * direction
	}
	return { x: place.x, y }
}

// Where the tags of these boxes stand on an area, all in pixels of the screen: each above the
// top left corner of its box, moved into the area and below any tag it would cover, or above
// where there is no room below. A box outside the area has none.
function placeTags(boxes: readonly (Point & Size)[], area: Size, tag: Size): (Point | undefined)[] {
	const placed: Point[] = []
	return boxes.map((box) => {
		const isInView =
			box.x < area.width && box.x + box.width > 0 && box.y < area.height && box.y + box.height > 0
		if (!isInView) return undefined

		const lowest = Math.max(0, area.height - tag.height)
		const start = {
			x: Math.max(0, Math.min(box.x, area.width - tag.width)),
			y: Math.max(0, Math.min(box.y - tag.height, lowest)),
		}
		const free = ([1, -1] as const)
			.map((direction) => movePast(start, placed, tag, direction))
			.find(({ y }) => y >= 0 && y <= lowest)
		// With no room at all, it covers another one rather than leaving the area.
		const place = free ?? start
		placed.push(place)
		return place
	})
}

export { placeTags }
