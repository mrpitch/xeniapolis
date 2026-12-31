// The outline of a form as the `d` of an SVG path, in a box of `w` × `h`. The names are
// PowerPoint's. Undefined for a form that has no outline here.

interface Box {
	w: number
	h: number
	// The shorter side, which PowerPoint measures corners and frames by.
	m: number
	// The first adjust value, which is the only one most forms have, and all of them.
	adjust: number | undefined
	adjusts: readonly number[]
}

// The cloud on PowerPoint's own grid of 43200 units: `[rx, ry, x, y]` of each arc, and where
// the lines of its billows start.
const CLOUD_GRID = 43200
const CLOUD_START = [3900, 14370]
const CLOUD_ARCS = [
	[6753, 9190, 14005, 5202],
	[5333, 7267, 22456, 3432],
	[4365, 5945, 29833, 2481],
	[4857, 6595, 38318, 5576],
	[5333, 7273, 41818, 15460],
	[6775, 9220, 37404, 30203],
	[5785, 7867, 28556, 36813],
	[6752, 9215, 16480, 39264],
	[7720, 10543, 5805, 35470],
	[4360, 5918, 2114, 25548],
	[4345, 5945, 3900, 14370],
]
const CLOUD_BILLOWS = [
	{ start: [4693, 26177], arc: [4345, 5945, 2160, 25380] },
	{ start: [6928, 34899], arc: [4360, 5918, 5820, 35280] },
	{ start: [16478, 39090], arc: [6752, 9215, 15810, 37350] },
	{ start: [28827, 34751], arc: [6752, 9215, 28560, 36660] },
	{ start: [34129, 22954], arc: [5785, 7867, 37380, 30090] },
	{ start: [41798, 15354], arc: [5333, 7273, 40350, 18030] },
	{ start: [38324, 5426], arc: [4857, 6595, 38400, 6690] },
	{ start: [29078, 3952], arc: [4857, 6595, 29820, 2340] },
	{ start: [22141, 4720], arc: [4365, 5945, 22500, 3330] },
	{ start: [14000, 5192], arc: [6753, 9190, 15300, 6540] },
	{ start: [4127, 15789], arc: [6753, 9190, 3900, 14370] },
]

function cloudPath({ w, h }: Box, start: number[], arcs: number[][]): string {
	const sx = w / CLOUD_GRID
	const sy = h / CLOUD_GRID
	const curves = arcs.map(([rx, ry, x, y]) => `A${rx * sx},${ry * sy} 0 0 1 ${x * sx},${y * sy}`)
	return `M${start[0] * sx},${start[1] * sy}${curves.join('')}`
}

// How far from the edge a scroll turns: half its curl.
function scrollCurl({ m, adjust = 0.125 }: Box): number {
	return (m * Math.min(adjust, 0.25)) / 2
}

// How long the head of an arrow is.
function arrowHead(length: number, breadth: number): number {
	return Math.min(length, breadth / 2)
}

// The shaft and the head of the arrow with a notch, whose values are the thickness of the one and
// the length of the other. The notch is as steep as the head.
function notchedArrow({ w, h, m, adjusts }: Box) {
	const [shaft = 0.5, length = 0.5] = adjusts
	const thickness = Math.min(shaft, 1)
	const head = Math.min(w, m * length)
	return { head, notch: head * thickness, top: (h * (1 - thickness)) / 2 }
}

// The arrow that points up and down, with the same two values. Its heads take half its height at
// the most.
function doubleArrow({ w, h, m, adjusts }: Box) {
	const [shaft = 0.5, length = 0.5] = adjusts
	const thickness = Math.min(shaft, 1)
	const head = Math.min(h / 2, m * length)
	return { head, slope: head * thickness, side: (w * (1 - thickness)) / 2 }
}

function round(value: number): number {
	return Math.round(value * 1000) / 1000
}

// The point of an ellipse around the middle of the box that lies at an angle seen from there,
// clockwise from the right.
function ellipsePoint({ w, h }: Box, rx: number, ry: number, angle: number): string {
	const t = Math.atan2(rx * Math.sin(angle), ry * Math.cos(angle))
	return `${round(w / 2 + rx * Math.cos(t))},${round(h / 2 + ry * Math.sin(t))}`
}

function rect({ w, h }: Box): string {
	return `M0,0H${w}V${h}H0Z`
}

const OUTLINES: Record<string, (box: Box) => string> = {
	rect,
	// Its slanted edges need shades of the fill; without them it is a rectangle.
	bevel: rect,
	roundRect({ w, h, m, adjust = 0.1667 }) {
		const r = m * Math.min(adjust, 0.5)
		return `M${r},0H${w - r}A${r},${r} 0 0 1 ${w},${r}V${h - r}A${r},${r} 0 0 1 ${w - r},${h}H${r}A${r},${r} 0 0 1 0,${h - r}V${r}A${r},${r} 0 0 1 ${r},0Z`
	},
	ellipse({ w, h }) {
		const rx = w / 2
		const ry = h / 2
		return `M0,${ry}A${rx},${ry} 0 1 0 ${w},${ry}A${rx},${ry} 0 1 0 0,${ry}Z`
	},
	rightArrow({ w, h }) {
		const a = arrowHead(w, h)
		return `M0,${h * 0.25}H${w - a}V0L${w},${h / 2}L${w - a},${h}V${h * 0.75}H0Z`
	},
	leftArrow({ w, h }) {
		const a = arrowHead(w, h)
		return `M${w},${h * 0.25}H${a}V0L0,${h / 2}L${a},${h}V${h * 0.75}H${w}Z`
	},
	upArrow({ w, h }) {
		const a = arrowHead(h, w)
		return `M${w * 0.25},${h}V${a}H0L${w / 2},0L${w},${a}H${w * 0.75}V${h}Z`
	},
	downArrow({ w, h }) {
		const a = arrowHead(h, w)
		return `M${w * 0.25},0V${h - a}H0L${w / 2},${h}L${w},${h - a}H${w * 0.75}V0Z`
	},
	// Comes up from the bottom left, turns right and ends in an arrow head.
	bentArrow({ w, h, m, adjust = 0.25 }) {
		const t = m * Math.min(adjust, 0.5)
		const head = m * 0.5
		const top = head / 2 - t / 2
		return `M0,${h}V${top}H${w - t}V0L${w},${head / 2}L${w - t},${head}V${top + t}H${t}V${h}Z`
	},
	chevron({ w, h, m, adjust = 0.5 }) {
		const a = Math.min(w, m * adjust)
		return `M0,0H${w - a}L${w},${h / 2}L${w - a},${h}H0L${a},${h / 2}Z`
	},
	homePlate({ w, h, m, adjust = 0.5 }) {
		const a = Math.min(w, m * adjust)
		return `M0,0H${w - a}L${w},${h / 2}L${w - a},${h}H0Z`
	},
	upDownArrow(box) {
		const { w, h } = box
		const { head, side } = doubleArrow(box)
		return `M${w / 2},0L${w},${head}H${w - side}V${h - head}H${w}L${w / 2},${h}L0,${h - head}H${side}V${head}H0Z`
	},
	notchedRightArrow(box) {
		const { w, h } = box
		const { head, notch, top } = notchedArrow(box)
		return `M0,${top}H${w - head}V0L${w},${h / 2}L${w - head},${h}V${h - top}H0L${notch},${h / 2}Z`
	},
	diamond({ w, h }) {
		return `M${w / 2},0L${w},${h / 2}L${w / 2},${h}L0,${h / 2}Z`
	},
	triangle({ w, h }) {
		return `M${w / 2},0L${w},${h}H0Z`
	},
	rtTriangle({ w, h }) {
		return `M0,0L${w},${h}H0Z`
	},
	trapezoid({ w, h, m, adjust = 0.25 }) {
		const a = Math.min(m * adjust, w / 2)
		return `M${a},0H${w - a}L${w},${h}H0Z`
	},
	dodecagon({ w, h }) {
		const [x1, x2, y1, y2] = [w * 0.134, w * 0.366, h * 0.134, h * 0.366]
		return `M0,${y2}L${x1},${y1}L${x2},0H${w - x2}L${w - x1},${y1}L${w},${y2}V${h - y2}L${w - x1},${h - y1}L${w - x2},${h}H${x2}L${x1},${h - y1}L0,${h - y2}Z`
	},
	// The folded part is left out, so its corner is cut off.
	foldedCorner({ w, h, m, adjust = 0.1667 }) {
		const c = m * Math.min(adjust, 0.5)
		return `M0,0H${w}V${h - c}L${w - c},${h}H0Z`
	},
	// A hollow frame: the inner edge is a hole by the even-odd rule.
	frame({ w, h, m, adjust = 0.125 }) {
		const t = m * adjust
		return `M0,0H${w}V${h}H0ZM${t},${t}V${h - t}H${w - t}V${t}Z`
	},
	cloud(box) {
		return `${cloudPath(box, CLOUD_START, CLOUD_ARCS)}Z`
	},
	// A ring: its inner edge is a hole by the even-odd rule.
	donut({ w, h, m, adjust = 0.25 }) {
		const t = m * Math.min(adjust, 0.5)
		const [rx, ry] = [w / 2, h / 2]
		return `M0,${ry}A${rx},${ry} 0 1 0 ${w},${ry}A${rx},${ry} 0 1 0 0,${ry}ZM${t},${ry}A${rx - t},${ry - t} 0 1 0 ${w - t},${ry}A${rx - t},${ry - t} 0 1 0 ${t},${ry}Z`
	},
	// Ten points, the first at the top. Its first value is how far out the corners between them
	// lie, its second widens the star until its points reach the sides of the box.
	star10({ w, h, adjusts }) {
		const [inner = 0.42533, widen = 1.05146] = adjusts
		const corners = Array.from({ length: 20 }, (_, index) => {
			const angle = (index * Math.PI) / 10 - Math.PI / 2
			const reach = index % 2 === 0 ? 1 : Math.min(inner, 0.5) * 2
			const x = w / 2 + (w / 2) * widen * reach * Math.cos(angle)
			return `${round(x)},${round(h / 2 + (h / 2) * reach * Math.sin(angle))}`
		})
		return `M${corners.join('L')}Z`
	},
	// A piece of a ring, clockwise from its first angle to its second. PowerPoint counts an
	// angle in 60000ths of a degree. Its third value is the thickness.
	blockArc(box) {
		const { w, h, m, adjusts } = box
		const [from = 108, to = 0, thickness = 0.25] = adjusts
		const [start, end] = [from, to].map((value) => (value * 100000 * Math.PI) / 180 / 60000)
		const t = m * Math.min(thickness, 0.5)
		const [rx, ry] = [w / 2, h / 2]
		const large = (end - start + 4 * Math.PI) % (2 * Math.PI) > Math.PI + 1e-9 ? 1 : 0
		return `M${ellipsePoint(box, rx, ry, start)}A${rx},${ry} 0 ${large} 1 ${ellipsePoint(box, rx, ry, end)}L${ellipsePoint(box, rx - t, ry - t, end)}A${rx - t},${ry - t} 0 ${large} 0 ${ellipsePoint(box, rx - t, ry - t, start)}Z`
	},
	// A sheet rolled up at its top right and its bottom left.
	verticalScroll(box) {
		const { w, h } = box
		const r = scrollCurl(box)
		return `M${2 * r},${h - 2 * r}V${r}A${r},${r} 0 0 1 ${3 * r},0H${w - r}A${r},${r} 0 0 1 ${w - r},${2 * r}H${w - 2 * r}V${h - r}A${r},${r} 0 0 1 ${w - 3 * r},${h}H${r}A${r},${r} 0 0 1 ${r},${h - 2 * r}Z`
	},
	can({ w, h, m }) {
		const r = Math.min(h / 2, m * 0.125)
		return `M0,${r}A${w / 2},${r} 0 0 1 ${w},${r}V${h - r}A${w / 2},${r} 0 0 1 0,${h - r}ZM0,${r}A${w / 2},${r} 0 0 0 ${w},${r}`
	},
}

// The lines inside a form, which are drawn but never filled.
const DETAILS: Record<string, (box: Box) => string> = {
	cloud(box) {
		return CLOUD_BILLOWS.map(({ start, arc }) => cloudPath(box, start, [arc])).join('')
	},
	verticalScroll(box) {
		const { w, h } = box
		const r = scrollCurl(box)
		const s = r / 2
		return `M${3 * r},0A${r},${r} 0 0 1 ${3 * r},${2 * r}A${s},${s} 0 0 1 ${3 * r},${r}H${4 * r}M${w - 2 * r},${2 * r}H${3 * r}M${r},${h - 2 * r}A${s},${s} 0 0 1 ${r},${h - r}H${2 * r}M${r},${h}A${r},${r} 0 0 0 ${2 * r},${h - r}V${h - 2 * r}`
	},
}

// The parts of a form that PowerPoint draws in a darker shade of its fill.
const SHADES: Record<string, (box: Box) => string> = {
	verticalScroll(box) {
		const { h } = box
		const r = scrollCurl(box)
		const s = r / 2
		return `M${4 * r},${r}A${r},${r} 0 0 1 ${3 * r},${2 * r}A${s},${s} 0 0 1 ${3 * r},${r}ZM${2 * r},${h - r}A${r},${r} 0 1 1 ${r},${h - 2 * r}A${s},${s} 0 0 1 ${r},${h - r}Z`
	},
}

// How far the words keep from the edges of a form that doesn't fill its box: left, top, right,
// bottom. PowerPoint's own values, but half of them for an ellipse, whose short labels need
// the room.
type Insets = readonly [number, number, number, number]
const WORD_INSETS: Record<string, (box: Box) => Insets> = {
	ellipse: ({ w, h }) => [w * 0.073, h * 0.073, w * 0.073, h * 0.073],
	cloud: ({ w, h }) => [w * 0.138, h * 0.151, w * 0.209, h * 0.197],
	verticalScroll(box) {
		const curl = 2 * scrollCurl(box)
		return [curl, curl, curl, 0]
	},
	// The shaft, and the head as far as it is as wide as the shaft.
	rightArrow: ({ w, h }) => [0, h * 0.25, arrowHead(w, h) / 2, h * 0.25],
	upDownArrow(box) {
		const { slope, side } = doubleArrow(box)
		return [side, slope, side, slope]
	},
	// The slope of the head meets the edge of the shaft as far from the tip as the notch is deep.
	notchedRightArrow(box) {
		const { notch, top } = notchedArrow(box)
		return [notch, top, notch, top]
	},
	leftArrow: ({ w, h }) => [arrowHead(w, h) / 2, h * 0.25, 0, h * 0.25],
	upArrow: ({ w, h }) => [w * 0.25, arrowHead(h, w) / 2, w * 0.25, 0],
	downArrow: ({ w, h }) => [w * 0.25, 0, w * 0.25, arrowHead(h, w) / 2],
}

// The forms whose words need no more than their box: it is their outline, or the outline is a
// band around the words.
const BOX_FORMS = new Set(['rect', 'bevel', 'frame', 'blockArc'])

// Whether the words of a form have to be checked against its outline, not only its box.
function isBoundByOutline(shape: string): boolean {
	return !BOX_FORMS.has(shape)
}

function boxOf(width: number, height: number, adjusts: readonly number[]): Box {
	return { w: width, h: height, m: Math.min(width, height), adjust: adjusts[0], adjusts }
}

function wordInsets(
	shape: string,
	width: number,
	height: number,
	adjusts: readonly number[] = [],
): Insets {
	const insets = Object.hasOwn(WORD_INSETS, shape) ? WORD_INSETS[shape] : undefined
	return insets?.(boxOf(width, height, adjusts)) ?? [0, 0, 0, 0]
}

function pathFrom(
	paths: Record<string, (box: Box) => string>,
	shape: string,
	width: number,
	height: number,
	adjusts: readonly number[],
): string | undefined {
	const path = Object.hasOwn(paths, shape) ? paths[shape] : undefined
	return path?.(boxOf(width, height, adjusts))
}

function shapePath(
	shape: string,
	width: number,
	height: number,
	adjusts: readonly number[] = [],
): string | undefined {
	return pathFrom(OUTLINES, shape, width, height, adjusts)
}

function shapeDetail(
	shape: string,
	width: number,
	height: number,
	adjusts: readonly number[] = [],
): string | undefined {
	return pathFrom(DETAILS, shape, width, height, adjusts)
}

function shapeShade(
	shape: string,
	width: number,
	height: number,
	adjusts: readonly number[] = [],
): string | undefined {
	return pathFrom(SHADES, shape, width, height, adjusts)
}

export { isBoundByOutline, shapeDetail, shapePath, shapeShade, wordInsets }
