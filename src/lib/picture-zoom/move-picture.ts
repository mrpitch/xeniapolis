import { type Box, boxOnArea, overlaps, type Point, type Size, TOUCH } from './box'

// A picture as it is drawn: 1 is its own size, and its middle is `x` and `y` away
// from the middle of the area that shows it.
interface PictureView extends Point {
	readonly scale: number
	// How far the picture may stand off an edge it would stop at, in pixels of the screen. What
	// lies on the area would cover a part in the corner of the picture otherwise.
	readonly beyond?: Point
	// The scale of a view that is smaller than the whole picture in the area, because something
	// lies on the area. Until the picture is as large as that again, it gets no smaller than this.
	readonly least?: number
}

interface PictureFrame {
	readonly picture: Size
	readonly area: Size
	// The scale that shows the whole picture; it never gets smaller, except in a view with `least`.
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

// How far the wheel turns until the scale has grown about 2.7 times: a turn of it comes in
// larger numbers than a pinch.
const PINCH_TRAVEL = 100
const WHEEL_TRAVEL = 400

// Firefox counts the turn of a mouse wheel in lines, three where others say 120px.
const LINE_HEIGHT = 40
const DELTA_LINE = 1

// The least a notch of a mouse wheel turns in pixels, on a screen that enlarges the page. A pinch
// comes in many small steps: one as large as this would double the picture at once.
const NOTCH = 60

// How many times as large a turn of the wheel makes the picture. A pinch on a touchpad arrives as a
// wheel with Ctrl, and so does a mouse wheel turned while the reader holds Ctrl, in lines or in
// whole notches.
function wheelFactor({
	deltaY,
	deltaMode,
	ctrlKey,
}: Pick<WheelEvent, 'deltaY' | 'deltaMode' | 'ctrlKey'>): number {
	const isInLines = deltaMode === DELTA_LINE
	const turn = isInLines ? deltaY * LINE_HEIGHT : deltaY
	const isPinch = ctrlKey && !isInLines && Math.abs(turn) < NOTCH
	return Math.exp(-turn / (isPinch ? PINCH_TRAVEL : WHEEL_TRAVEL))
}

// How far a picture can move from the middle of the area until its edge is in view.
function reachOf(scale: number, { picture, area }: PictureFrame): Point {
	return {
		x: Math.max(0, (picture.width * scale - area.width) / 2),
		y: Math.max(0, (picture.height * scale - area.height) / 2),
	}
}

// The picture after a zoom, a drag or both at once, as in a pinch. Where the
// picture is longer than the area, it covers it to both edges; else it is centred. Only a
// view that stands beyond an edge may stay there, until a zoom shows the whole picture.
function movePicture(
	view: PictureView,
	{ scale, at = { x: 0, y: 0 }, by = { x: 0, y: 0 } }: PictureMove,
	frame: PictureFrame,
): PictureView {
	const smallest = Math.min(frame.fitted, view.least ?? frame.fitted)
	const newScale = clamp(scale ?? view.scale, smallest, frame.largest)
	const least = newScale < frame.fitted ? view.least : undefined
	const factor = newScale / view.scale
	const reach = reachOf(newScale, frame)
	// Zoomed out, or in an area grown so large that it shows the whole picture.
	const isWhole =
		least === undefined &&
		newScale <= frame.fitted &&
		(scale !== undefined || view.scale < frame.fitted)
	const beyond = isWhole ? undefined : view.beyond
	// The left edge can come out from under what covers it, but not with the whole picture in view.
	const covered = newScale > frame.fitted ? (frame.covered ?? 0) : 0
	const overX = (frame.picture.width * newScale - frame.area.width) / 2
	const farthest = { x: Math.max(reach.x, overX + covered), y: reach.y }

	function moved(axis: 'x' | 'y') {
		const extra = beyond?.[axis] ?? 0
		return clamp(
			at[axis] - (at[axis] - view[axis]) * factor + by[axis],
			-reach[axis] + Math.min(0, extra),
			Math.max(farthest[axis], reach[axis] + extra),
		)
	}

	return {
		scale: newScale,
		x: moved('x'),
		y: moved('y'),
		...(beyond && { beyond }),
		...(least !== undefined && { least }),
	}
}

// The part of the picture that the area shows, in pixels of the picture. It reaches over
// the picture's edge where that is shorter than the area.
function visiblePart({ scale, x, y }: PictureView, { picture, area }: PictureFrame): Box {
	return {
		x: picture.width / 2 - (area.width / 2 + x) / scale,
		y: picture.height / 2 - (area.height / 2 + y) / scale,
		width: area.width / scale,
		height: area.height / scale,
	}
}

// How much of the area a part may take that is shown with something around it.
const MAX_PART_SHARE = 0.8

// How many arrangements of the covers are tried at most.
const MAX_ARRANGEMENTS = 8

// The space between a part and what lies on the area, in pixels of the screen.
const COVER_GAP = 8

// What lies on the area and hides the picture there while it shows this part of it: boxes in
// pixels of the screen, from the area's top left corner.
type CoversOf = (visible: Box, isWhole: boolean) => readonly Box[]

// Whether a view shows the whole picture in its place.
function isFittedView({ scale, beyond, least }: PictureView, { fitted }: PictureFrame): boolean {
	return scale <= fitted && !beyond && least === undefined
}

// Whether a view shows the whole picture, in its place or beside what lies on the area.
function isWholeView(view: PictureView, frame: PictureFrame): boolean {
	const { x, y, width, height } = visiblePart(view, frame)
	const touch = TOUCH / view.scale
	return (
		isFittedView(view, frame) ||
		(x <= touch &&
			y <= touch &&
			x + width >= frame.picture.width - touch &&
			y + height >= frame.picture.height - touch)
	)
}

// Whether a view gets no smaller.
function isSmallestView(view: PictureView, frame: PictureFrame): boolean {
	return isFittedView(view, frame) || (view.least !== undefined && view.scale <= view.least)
}

// The space a part needs on the area for what stands around it, in pixels of the screen: a line
// on each side and, at the top, a tag.
interface Room {
	readonly top: number
	readonly side: number
}

const NO_ROOM: Room = { top: 0, side: 0 }

function withRoom({ x, y, width, height }: Box, { top, side }: Room): Box {
	return { x: x - side, y: y - top, width: width + 2 * side, height: height + top + side }
}

function withoutRoom({ x, y, width, height }: Box, { top, side }: Room): Box {
	return { x: x + side, y: y + top, width: width - 2 * side, height: height - top - side }
}

// Every box between the edges of the area and of the covers that no cover reaches into.
function freeBoxes(area: Size, covers: readonly Box[]): Box[] {
	const lefts = [0, ...covers.map(({ x, width }) => x + width)]
	const rights = [area.width, ...covers.map(({ x }) => x)]
	const tops = [0, ...covers.map(({ y, height }) => y + height)]
	const bottoms = [area.height, ...covers.map(({ y }) => y)]
	return lefts
		.flatMap((x) => rights.map((right) => ({ x, width: right - x })))
		.flatMap((across) =>
			tops.flatMap((y) => bottoms.map((bottom) => ({ ...across, y, height: bottom - y }))),
		)
		.filter(
			(box) => box.width > 0 && box.height > 0 && !covers.some((cover) => overlaps(box, cover)),
		)
}

function placeOf(part: Box, view: PictureView, frame: PictureFrame): Box {
	return boxOnArea(part, visiblePart(view, frame), view.scale)
}

interface Candidate {
	readonly view: PictureView
	// How far the picture stands past its edge, and how far the part is from where it should be.
	readonly beyondBy: number
	readonly shiftedBy: number
}

// The view that shows a part at one scale inside a free box of the area: as near to the middle
// of the box `about` as it can, and past the edge of the picture only if it must.
function placeInBox(
	part: Box,
	scale: number,
	{ about, free }: { about: Box; free: Box },
	currentFrame: PictureFrame,
): Candidate | undefined {
	// The free box already leaves out what lies on the area.
	const frame = { ...currentFrame, covered: 0 }
	const { picture, area, fitted } = frame
	const least = scale < fitted ? { least: scale } : undefined
	const centred = movePicture(
		{
			scale,
			x: (picture.width / 2 - part.x - part.width / 2) * scale + middleOffset(about, area).x,
			y: (picture.height / 2 - part.y - part.height / 2) * scale + middleOffset(about, area).y,
			...least,
		},
		{},
		frame,
	)
	const place = placeOf(part, centred, frame)
	const spare = { x: free.width - place.width, y: free.height - place.height }
	if (spare.x < -TOUCH || spare.y < -TOUCH) return undefined

	const reach = reachOf(scale, frame)
	function shifted(axis: 'x' | 'y') {
		const shift = clamp(place[axis], free[axis], free[axis] + spare[axis]) - place[axis]
		const target = centred[axis] + shift
		return { shift, target, beyond: target - clamp(target, -reach[axis], reach[axis]) }
	}
	const [x, y] = [shifted('x'), shifted('y')]
	const beyond = { x: x.beyond, y: y.beyond }
	const beyondBy = Math.hypot(beyond.x, beyond.y)
	const view: PictureView = {
		scale,
		x: x.target,
		y: y.target,
		...(beyondBy > TOUCH && { beyond }),
		...least,
	}
	return { view, beyondBy, shiftedBy: Math.hypot(x.shift, y.shift) }
}

// How far the middle of a box is from the middle of the area.
function middleOffset({ x, y, width, height }: Box, area: Size): Point {
	return { x: x + (width - area.width) / 2, y: y + (height - area.height) / 2 }
}

// The view that shows a part inside a free box of the area, at the `wanted` scale or as large as
// it fits, and as near to the middle of the area as it can.
function viewInBox(part: Box, wanted: number, free: Box, frame: PictureFrame) {
	const { area, fitted, largest } = frame
	const whole = Math.min(fittedScale(part, area) * MAX_PART_SHARE, fittedScale(part, free))
	const scale = clamp(Math.min(wanted, whole), fitted, largest)
	return placeInBox(part, scale, { about: { x: 0, y: 0, ...area }, free }, frame)
}

// The covers in one view, each with the space around it.
function coversIn(view: PictureView, frame: PictureFrame, coversOf: CoversOf): Box[] {
	return coversOf(visiblePart(view, frame), isWholeView(view, frame)).map(
		({ x, y, width, height }) => ({
			x: x - COVER_GAP,
			y: y - COVER_GAP,
			width: width + 2 * COVER_GAP,
			height: height + 2 * COVER_GAP,
		}),
	)
}

// The views in which nothing covers the part or the `room` around it, the best one first. A
// cover can change its place with the view, so each arrangement a view leads to is tried as well.
function clearViews(
	part: Box,
	frame: PictureFrame,
	coversOf: CoversOf,
	toView: (free: Box) => Candidate | undefined,
	room: Room = NO_ROOM,
) {
	const arrangements: Box[][] = [[]]
	const known = new Set<string>()
	const clear: Candidate[] = []

	function add(covers: Box[]) {
		const key = JSON.stringify(covers)
		if (known.has(key) || known.size >= MAX_ARRANGEMENTS) return
		known.add(key)
		arrangements.push(covers)
	}

	// It grows while it is read.
	for (const arrangement of arrangements) {
		for (const free of freeBoxes(frame.area, arrangement)) {
			const candidate = toView(free)
			if (!candidate) continue
			const covers = coversIn(candidate.view, frame, coversOf)
			const place = withRoom(placeOf(part, candidate.view, frame), room)
			if (covers.some((cover) => overlaps(place, cover))) {
				add(covers)
				add([...arrangement, ...covers])
			} else clear.push(candidate)
		}
	}
	return clear
		.sort(
			(a, b) => b.view.scale - a.view.scale || a.beyondBy - b.beyondBy || a.shiftedBy - b.shiftedBy,
		)
		.map(({ view }) => view)
}

// The picture moved so that a part of it is in view and clear of what covers the area, enlarged
// to at least `readable`, or as far as the whole part fits. A view that already shows it so
// stays; else the part comes as near to the middle as it can. Where it is clear nowhere, it is
// shown as if nothing covered it.
function showPart(
	view: PictureView,
	part: Box,
	readable: number,
	frame: PictureFrame,
	coversOf: CoversOf = () => [],
): PictureView {
	const { area } = frame
	const place = placeOf(part, view, frame)
	const isInView =
		place.x >= 0 &&
		place.y >= 0 &&
		place.x + place.width <= area.width &&
		place.y + place.height <= area.height
	const isCovered = coversIn(view, frame, coversOf).some((cover) => overlaps(place, cover))
	if (isInView && !isCovered && view.scale >= readable) return view

	const wanted = Math.max(view.scale, readable)
	const [clear] = clearViews(part, frame, coversOf, (free) => viewInBox(part, wanted, free, frame))
	return clear ?? viewInBox(part, wanted, { x: 0, y: 0, ...area }, frame)?.view ?? view
}

// The space around a framed part, as a share of the part on each side.
const PART_MARGIN = 0.1

// The picture with a part of it, or the whole of it, as large as it fits into the area clear of
// what lies there: of all the places it could take, the one that shows it largest. The whole
// picture can get smaller for that than it is in an empty area. Where nothing is clear, it is
// shown as if nothing covered it.
function framePart(
	framed: Box | undefined,
	frame: PictureFrame,
	{ coversOf = () => [], room = NO_ROOM }: { coversOf?: CoversOf; room?: Room } = {},
): PictureView {
	const part = framed ?? { x: 0, y: 0, ...frame.picture }
	const share = framed ? 1 + 2 * PART_MARGIN : 1
	// A single line has no height.
	const size = { width: Math.max(1, part.width) * share, height: Math.max(1, part.height) * share }

	function toView(box: Box) {
		const free = withoutRoom(box, room)
		if (free.width <= 0 || free.height <= 0) return undefined
		const scale = Math.min(fittedScale(size, free), frame.largest)
		return placeInBox(part, scale, { about: free, free }, frame)
	}

	const [clear] = clearViews(part, frame, coversOf, toView, room)
	const whole = { scale: frame.fitted, x: 0, y: 0 }
	return clear ?? toView({ x: 0, y: 0, ...frame.area })?.view ?? whole
}

// A view as it stands, wherever that is, so that a move goes on from there.
function standingView({ scale, x, y }: PictureView, frame: PictureFrame): PictureView {
	const reach = reachOf(scale, frame)
	const beyond = { x: x - clamp(x, -reach.x, reach.x), y: y - clamp(y, -reach.y, reach.y) }
	return {
		scale,
		x,
		y,
		...(Math.hypot(beyond.x, beyond.y) > TOUCH && { beyond }),
		...(scale < frame.fitted && { least: scale }),
	}
}

// The view on the way from one to another, at a `progress` from 0 to 1. The scale grows by the
// same factor all the way, and what both views show keeps to a straight line.
function viewBetween(
	from: PictureView,
	to: PictureView,
	progress: number,
	frame: PictureFrame,
): PictureView {
	const scale = from.scale * (to.scale / from.scale) ** progress
	const isZoom = Math.abs(to.scale / from.scale - 1) > 1e-6
	const way = isZoom ? (1 / scale - 1 / from.scale) / (1 / to.scale - 1 / from.scale) : progress
	function along(axis: 'x' | 'y') {
		const [start, end] = [from[axis] / from.scale, to[axis] / to.scale]
		return (start + (end - start) * way) * scale
	}
	return standingView({ scale, x: along('x'), y: along('y') }, frame)
}

// The same view in an area of another size, with the picture at its place from the top left.
function viewInArea(view: PictureView, from: Size, to: PictureFrame): PictureView {
	const x = view.x + (from.width - to.area.width) / 2
	const y = view.y + (from.height - to.area.height) / 2
	return standingView({ ...view, x, y }, to)
}

// Whether two views show the same.
function isSameView(a: PictureView, b: PictureView): boolean {
	return (
		Math.abs(a.scale / b.scale - 1) < 1e-6 &&
		Math.abs(a.x - b.x) < TOUCH &&
		Math.abs(a.y - b.y) < TOUCH
	)
}

export {
	type CoversOf,
	fittedScale,
	framePart,
	isFittedView,
	isSameView,
	isSmallestView,
	isWholeView,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	type Room,
	showPart,
	viewBetween,
	viewInArea,
	visiblePart,
	wheelFactor,
}
