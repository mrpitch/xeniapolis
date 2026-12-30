// The outline of a form as the `d` of an SVG path, in a box of `w` × `h`. The names are
// PowerPoint's. Undefined for a form that has no outline here.

interface Box {
	w: number
	h: number
	// The shorter side, which PowerPoint measures corners and frames by.
	m: number
	adjust: number | undefined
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
		const a = Math.min(w, h / 2)
		return `M0,${h * 0.25}H${w - a}V0L${w},${h / 2}L${w - a},${h}V${h * 0.75}H0Z`
	},
	leftArrow({ w, h }) {
		const a = Math.min(w, h / 2)
		return `M${w},${h * 0.25}H${a}V0L0,${h / 2}L${a},${h}V${h * 0.75}H${w}Z`
	},
	upArrow({ w, h }) {
		const a = Math.min(h, w / 2)
		return `M${w * 0.25},${h}V${a}H0L${w / 2},0L${w},${a}H${w * 0.75}V${h}Z`
	},
	downArrow({ w, h }) {
		const a = Math.min(h, w / 2)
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
	can({ w, h, m }) {
		const r = Math.min(h / 2, m * 0.125)
		return `M0,${r}A${w / 2},${r} 0 0 1 ${w},${r}V${h - r}A${w / 2},${r} 0 0 1 0,${h - r}ZM0,${r}A${w / 2},${r} 0 0 0 ${w},${r}`
	},
}

function shapePath(
	shape: string,
	width: number,
	height: number,
	adjust?: number,
): string | undefined {
	const outline = Object.hasOwn(OUTLINES, shape) ? OUTLINES[shape] : undefined
	return outline?.({ w: width, h: height, m: Math.min(width, height), adjust })
}

export { shapePath }
