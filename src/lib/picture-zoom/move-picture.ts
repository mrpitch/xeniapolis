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
	{ picture, area, fitted, largest }: PictureFrame,
): PictureView {
	const newScale = clamp(scale, fitted, largest)
	const factor = newScale / view.scale
	const maxX = Math.max(0, (picture.width * newScale - area.width) / 2)
	const maxY = Math.max(0, (picture.height * newScale - area.height) / 2)
	return {
		scale: newScale,
		x: clamp(at.x - (at.x - view.x) * factor + by.x, -maxX, maxX),
		y: clamp(at.y - (at.y - view.y) * factor + by.y, -maxY, maxY),
	}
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

// How much of the area a part may take that is shown with something around it.
const MAX_PART_SHARE = 0.8

// The picture moved so that a part of it is in view, enlarged to at least `readable`, or as
// far as the whole part fits. A view that already shows it that large stays; else the part comes to
// the middle.
function showPart(
	view: PictureView,
	part: Point & Size,
	readable: number,
	frame: PictureFrame,
): PictureView {
	const { picture, area, fitted, largest } = frame
	const visible = visiblePart(view, frame)
	const isInView =
		part.x >= visible.x &&
		part.y >= visible.y &&
		part.x + part.width <= visible.x + visible.width &&
		part.y + part.height <= visible.y + visible.height
	if (isInView && view.scale >= readable) return view

	const whole = fittedScale(part, area) * MAX_PART_SHARE
	const scale = clamp(Math.min(Math.max(view.scale, readable), whole), fitted, largest)
	return movePicture(
		{
			scale,
			x: (picture.width / 2 - part.x - part.width / 2) * scale,
			y: (picture.height / 2 - part.y - part.height / 2) * scale,
		},
		{},
		frame,
	)
}

export {
	fittedScale,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	type Point,
	showPart,
	type Size,
	visiblePart,
}
