interface Size {
	readonly width: number
	readonly height: number
}

interface Point {
	readonly x: number
	readonly y: number
}

// A picture as it is drawn: 1 is its own size, and its middle is `x` and `y` away
// from the middle of the area that shows it.
interface PictureView extends Point {
	readonly scale: number
}

interface PictureFrame {
	readonly picture: Size
	readonly area: Size
	// The scale that shows the whole picture; it never gets smaller.
	readonly fitted: number
}

interface PictureMove {
	readonly scale?: number
	// The point that stays where it is while the scale changes, seen from the middle of the area.
	readonly at?: Point
	readonly by?: Point
}

const MAX_SCALE = 4
const SCALES = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, MAX_SCALE]
// The steps leave out a size this close to the one before or to the whole picture:
// it would hardly look different.
const MIN_STEP = 1.2

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

// The scale that shows a picture whole, but never larger than it is.
function fittedScale(picture: Size, area: Size): number {
	return Math.min(1, area.width / picture.width, area.height / picture.height)
}

function nextScale(scale: number, direction: 'in' | 'out', fitted: number): number {
	if (direction === 'in') return SCALES.find((step) => step >= scale * MIN_STEP) ?? MAX_SCALE
	return SCALES.findLast((step) => step <= scale / MIN_STEP && step >= fitted * MIN_STEP) ?? fitted
}

// The picture after a zoom, a drag or both at once, as in a pinch. Where the
// picture is longer than the area, it covers it to both edges; else it is centred.
function movePicture(
	view: PictureView,
	{ scale = view.scale, at = { x: 0, y: 0 }, by = { x: 0, y: 0 } }: PictureMove,
	{ picture, area, fitted }: PictureFrame,
): PictureView {
	const newScale = clamp(scale, fitted, MAX_SCALE)
	const factor = newScale / view.scale
	const maxX = Math.max(0, (picture.width * newScale - area.width) / 2)
	const maxY = Math.max(0, (picture.height * newScale - area.height) / 2)
	return {
		scale: newScale,
		x: clamp(at.x - (at.x - view.x) * factor + by.x, -maxX, maxX),
		y: clamp(at.y - (at.y - view.y) * factor + by.y, -maxY, maxY),
	}
}

export {
	fittedScale,
	MAX_SCALE,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	type Point,
}
