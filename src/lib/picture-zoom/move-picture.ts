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
	readonly largest: number
	// How wide something lies over the left of the area. The picture can be moved out from under it.
	readonly covered?: number
}

type ScaleRange = Pick<PictureFrame, 'fitted' | 'largest'>

interface PictureMove {
	readonly scale?: number
	// The point that stays where it is while the scale changes, seen from the middle of the area.
	readonly at?: Point
	readonly by?: Point
}

// 25 %, 50 %, 75 %, 100 %, 150 %, 200 %, 300 %, 400 %, and so on up to 4096 times the size.
const DOUBLINGS = Array.from({ length: 12 }, (_, index) => 2 ** index)
const SCALES = [0.25, 0.5, 0.75, ...DOUBLINGS.flatMap((scale) => [scale, scale * 1.5]), 4096]
// The steps leave out a size this close to the one before or to the whole picture:
// it would hardly look different.
const MIN_STEP = 1.2

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value))
}

// The scale that shows a picture whole and as large as the area allows.
function fittedScale(picture: Size, area: Size): number {
	return Math.min(area.width / picture.width, area.height / picture.height)
}

function nextScale(
	scale: number,
	direction: 'in' | 'out',
	{ fitted, largest }: ScaleRange,
): number {
	if (direction === 'in') {
		return SCALES.find((step) => step >= scale * MIN_STEP && step <= largest) ?? largest
	}
	return SCALES.findLast((step) => step <= scale / MIN_STEP && step >= fitted * MIN_STEP) ?? fitted
}

// The picture after a zoom, a drag or both at once, as in a pinch. Where the
// picture is longer than the area, it covers it to both edges; else it is centred.
function movePicture(
	view: PictureView,
	{ scale = view.scale, at = { x: 0, y: 0 }, by = { x: 0, y: 0 } }: PictureMove,
	{ picture, area, fitted, largest, covered = 0 }: PictureFrame,
): PictureView {
	const newScale = clamp(scale, fitted, largest)
	const factor = newScale / view.scale
	const overX = (picture.width * newScale - area.width) / 2
	const maxX = Math.max(0, overX)
	const maxY = Math.max(0, (picture.height * newScale - area.height) / 2)
	return {
		scale: newScale,
		x: clamp(at.x - (at.x - view.x) * factor + by.x, -maxX, Math.max(0, overX + covered)),
		y: clamp(at.y - (at.y - view.y) * factor + by.y, -maxY, maxY),
	}
}

// The space around a part in view, as a share of the part on each side.
const PART_MARGIN = 0.1

// The picture with a part of it as large as it fits into the area, beside what covers the
// left of it. Near an edge of the picture the part can't always be in the middle. A part that
// only fits with the whole picture shows that.
function framePart(part: Point & Size, frame: PictureFrame): PictureView {
	const { picture, area, fitted, largest, covered = 0 } = frame
	// A single line has no height.
	const size = {
		width: Math.max(1, part.width) * (1 + 2 * PART_MARGIN),
		height: Math.max(1, part.height) * (1 + 2 * PART_MARGIN),
	}
	const free = { width: area.width - covered, height: area.height }
	const scale = clamp(fittedScale(size, free), fitted, largest)
	if (scale === fitted) return { scale, x: 0, y: 0 }
	const x = covered / 2 - (part.x + part.width / 2 - picture.width / 2) * scale
	const y = -(part.y + part.height / 2 - picture.height / 2) * scale
	return movePicture({ scale, x, y }, {}, frame)
}

// The part of the picture that the area shows, in pixels of the picture. It reaches over
// the picture's edge where that is shorter than the area.
function visiblePart({ scale, x, y }: PictureView, { picture, area }: PictureFrame): Point & Size {
	return {
		x: picture.width / 2 - (area.width / 2 + x) / scale,
		y: picture.height / 2 - (area.height / 2 + y) / scale,
		width: area.width / scale,
		height: area.height / scale,
	}
}

export {
	fittedScale,
	framePart,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	type Point,
	type Size,
	visiblePart,
}
