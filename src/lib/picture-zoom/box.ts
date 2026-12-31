interface Size {
	readonly width: number
	readonly height: number
}

interface Point {
	readonly x: number
	readonly y: number
}

interface Box extends Point, Size {}

// Boxes that overlap by less only touch, because the sums are rarely exact.
const TOUCH = 0.01

function overlaps(a: Box, b: Box): boolean {
	return (
		a.x + a.width - b.x > TOUCH &&
		b.x + b.width - a.x > TOUCH &&
		a.y + a.height - b.y > TOUCH &&
		b.y + b.height - a.y > TOUCH
	)
}

// Where a box of the picture lies on the area that shows the `visible` part of it, in pixels of
// the screen from the area's top left corner.
function boxOnArea({ x, y, width, height }: Box, visible: Point, scale: number): Box {
	return {
		x: (x - visible.x) * scale,
		y: (y - visible.y) * scale,
		width: width * scale,
		height: height * scale,
	}
}

export { type Box, boxOnArea, overlaps, type Point, type Size, TOUCH }
