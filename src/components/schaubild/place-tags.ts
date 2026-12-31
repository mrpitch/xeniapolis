import { type Box, overlaps, type Point, type Size } from '@/lib/picture-zoom'

// The place of a tag moved past all it would cover, downwards (1) or upwards (-1).
function movePast(place: Point, taken: readonly Box[], tag: Size, direction: 1 | -1): Point {
	let { y } = place
	// In the order it meets them, so a tag moved past one is then checked against the next.
	const inOrder = taken.toSorted((a, b) =>
		direction === 1 ? a.y - b.y : b.y + b.height - (a.y + a.height),
	)
	for (const other of inOrder) {
		if (!overlaps({ x: place.x, y, ...tag }, other)) continue
		y = direction === 1 ? other.y + other.height : other.y - tag.height
	}
	return { x: place.x, y }
}

// Where the tags of these boxes stand on an area, all in pixels of the screen: each above the
// top left corner of its box, moved into the area and below any tag it would cover, or above
// where there is no room below. A box outside the area has none. The tags move past the boxes in
// `keepClear` the same way.
function placeTags(
	boxes: readonly Box[],
	area: Size,
	tag: Size,
	keepClear: readonly Box[] = [],
): (Point | undefined)[] {
	const taken = [...keepClear]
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
			.map((direction) => movePast(start, taken, tag, direction))
			.find(({ y }) => y >= 0 && y <= lowest)
		// With no room at all, it covers another one rather than leaving the area.
		const place = free ?? start
		taken.push({ ...place, ...tag })
		return place
	})
}

export { placeTags }
