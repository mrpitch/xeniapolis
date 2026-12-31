import * as React from 'react'

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'

import type { Box, Point, Size } from './box'
import {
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
} from './move-picture'

// How far an arrow key moves the picture.
const KEY_STEP = 80

// The largest scale of a picture; above it, it only gets blurred.
const MAX_PICTURE_SCALE = 4

// How far a pointer moves until it drags the picture. Less is a click on something that lies on it.
// A finger is less steady than a mouse.
const DRAG_START = 4
const TOUCH_DRAG_START = 10

// How far the wheel turns until the scale has grown about 2.7 times: a turn of it comes in
// larger numbers than a pinch.
const PINCH_TRAVEL = 100
const WHEEL_TRAVEL = 400

// Firefox counts the turn of a mouse wheel in lines, three where others say 120px.
const LINE_HEIGHT = 40

// How much larger than the whole picture a close-up is, both framed for the reader's target.
const CLOSE_UP = 1.5

// How long the view glides to the next target, in milliseconds.
const GLIDE_TIME = 450

interface PictureZoomOptions {
	// The size of a drawing. It stays sharp, so it fills the area and grows up to its own
	// `largest` scale, and it is all the area is for, so the plain wheel zooms it too. Without
	// it the picture is the <img> in the area, never fitted larger than it is.
	drawing?: Size & { readonly largest: number }
	// What the reader is led to: its part of the picture is in view, or the whole picture if it
	// has none, until the reader moves the picture. Another object leads there anew.
	target?: { readonly framed?: Box }
	// The card over the left side of the area. The target is framed anew when its size changes, and
	// the picture can be dragged out from under it.
	coverRef?: React.RefObject<HTMLElement | null>
	// Reads from the page what lies on the area.
	readCovers?: () => CoversOf
	// What a target needs around it on the area. The same object every time.
	targetRoom?: Room
}

// A part of the picture that `show` has brought into view.
interface Shown {
	readonly part: Box
	readonly readable: number
}

// The area and what lies on it, read from the page together.
interface Measured {
	readonly frame: PictureFrame
	readonly coversOf?: CoversOf
	readonly windowHeight: number
}

// On the way to the view at rest.
interface Glide {
	readonly from: PictureView
	// From 0 to 1.
	readonly progress: number
}

// Starts and ends slowly.
function ease(time: number): number {
	return time < 0.5 ? 4 * time ** 3 : 1 - (2 - 2 * time) ** 3 / 2
}

// How far something lies over the left side of the area: not at all if it stands beside or below it.
function coveredWidth(area: DOMRect, cover: DOMRect | undefined): number {
	if (!cover || cover.top >= area.bottom || cover.left >= area.right) return 0
	return Math.max(0, cover.right - area.left)
}

const ARROWS: Record<string, Point> = {
	ArrowLeft: { x: KEY_STEP, y: 0 },
	ArrowRight: { x: -KEY_STEP, y: 0 },
	ArrowUp: { x: 0, y: KEY_STEP },
	ArrowDown: { x: 0, y: -KEY_STEP },
}

function distance(a: Point, b: Point): number {
	return Math.hypot(a.x - b.x, a.y - b.y)
}

function middle(a: Point, b: Point): Point {
	return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

// A point of the window, seen from the middle of the area.
function pointIn(area: HTMLElement, { clientX, clientY }: { clientX: number; clientY: number }) {
	const { left, top, width, height } = area.getBoundingClientRect()
	return { x: clientX - left - width / 2, y: clientY - top - height / 2 }
}

// Zooms and moves the one picture in an area: by buttons, by keys, by the wheel, with one
// pointer that drags and with two that pinch. The padding of the area is the space around the
// whole picture; an enlarged one fills the area to its edges.
export function usePictureZoom({
	drawing,
	target,
	coverRef,
	readCovers,
	targetRoom,
}: PictureZoomOptions = {}) {
	const areaRef = React.useRef<HTMLDivElement>(null)
	const pointersRef = React.useRef(new Map<number, Point>())
	const isMotionReduced = usePrefersReducedMotion()
	const [measured, setMeasured] = React.useState<Measured>()
	// What the reader did since they were led to `target`. Without a `view` the picture shows
	// whole, so a resize fits it to the new window.
	const [moved, setMoved] = React.useState<{
		readonly view?: PictureView
		// What the view is there for, until the reader moves the picture.
		readonly shown?: Shown
	}>()
	const [glide, setGlide] = React.useState<Glide>()
	const [lastTarget, setLastTarget] = React.useState(target)

	// Where the view is once no glide is under way.
	function restIn({ frame, coversOf }: Measured, by: typeof moved, to: typeof target): PictureView {
		if (by?.view) return movePicture(by.view, {}, frame)
		if (!by && to) return framePart(to.framed, frame, { coversOf, room: targetRoom })
		return { scale: frame.fitted, x: 0, y: 0 }
	}

	// What the reader sees now, on the way to `rest`.
	function seenFrom(rest: PictureView, { frame }: Measured): PictureView {
		return glide ? viewBetween(glide.from, rest, ease(glide.progress), frame) : rest
	}

	function startGlide(from: PictureView) {
		setGlide(isMotionReduced ? undefined : { from, progress: 0 })
	}

	// Led on, by a button or by the address, the reader leaves the old view behind for good. The
	// view glides there from what they saw, unless there was nothing to see yet.
	if (lastTarget !== target) {
		setLastTarget(target)
		setMoved(undefined)
		if (measured) startGlide(seenFrom(restIn(measured, moved, lastTarget), measured))
	}

	const frame = measured?.frame
	const rest = measured && restIn(measured, moved, target)
	const seen = measured && rest && seenFrom(rest, measured)

	// The reader takes over from what they see, also in the middle of a glide.
	function changeView(toView: (view: PictureView, currentFrame: PictureFrame) => PictureView) {
		if (!measured || !seen) return
		setGlide(undefined)
		setMoved((current) => {
			const view = current ? restIn(measured, current, target) : seen
			const next = toView(view, measured.frame)
			return { view: isFittedView(next, measured.frame) ? undefined : next }
		})
	}

	function change(toMove: (view: PictureView) => PictureMove) {
		changeView((view, currentFrame) => movePicture(view, toMove(view), currentFrame))
	}

	const zoomByWheel = React.useEffectEvent((event: WheelEvent) => {
		const area = areaRef.current
		// A pinch on a touchpad arrives as a wheel with Ctrl.
		if (!area || !(event.ctrlKey || drawing)) return
		event.preventDefault()
		const at = pointIn(area, event)
		const isInLines = event.deltaMode === WheelEvent.DOM_DELTA_LINE
		const turn = isInLines ? event.deltaY * LINE_HEIGHT : event.deltaY
		// A pinch never comes in lines: that is a mouse wheel turned with Ctrl held.
		const isPinch = event.ctrlKey && !isInLines
		const factor = Math.exp(-turn / (isPinch ? PINCH_TRAVEL : WHEEL_TRAVEL))
		change(({ scale }) => ({ scale: scale * factor, at }))
	})

	function read(): Measured | undefined {
		const area = areaRef.current
		const image = area?.querySelector('img')
		const picture = drawing ?? { width: image?.naturalWidth, height: image?.naturalHeight }
		if (!area || !picture.width || !picture.height) return undefined
		const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(area)
		const { clientWidth: width, clientHeight: height } = area
		const size = { width: picture.width, height: picture.height }
		const whole = fittedScale(size, {
			width: width - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight),
			height: height - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom),
		})
		return {
			frame: {
				picture: size,
				area: { width, height },
				fitted: drawing ? whole : Math.min(1, whole),
				largest: drawing ? Math.max(drawing.largest, whole) : MAX_PICTURE_SCALE,
				covered: coveredWidth(
					area.getBoundingClientRect(),
					coverRef?.current?.getBoundingClientRect(),
				),
			},
			coversOf: readCovers?.(),
			windowHeight: window.innerHeight,
		}
	}

	const measure = React.useEffectEvent(({ isArriving = false } = {}) => {
		const current = read()
		if (!current) return
		setMeasured(current)
		if (isArriving) return
		const isSameWidth = current.frame.area.width === measured?.frame.area.width
		const isSameArea = isSameWidth && current.frame.area.height === measured.frame.area.height
		// A row of controls that opens above a low area would push the part out of view.
		if (moved?.shown && !isSameArea) {
			showIn(current, moved.shown)
			return
		}
		if (!measured || !rest || !seen || moved || !(target || glide)) return
		// In a window of another size everything has moved already.
		if (!isSameWidth || current.windowHeight !== measured.windowHeight) {
			setGlide(undefined)
			return
		}
		const from = viewInArea(seen, measured.frame.area, current.frame)
		if (isSameArea && isSameView(rest, restIn(current, moved, target))) return
		// The card has another size, by a fold or by its text.
		startGlide(from)
	})

	// The card has the text of the new target now, and with it another size.
	React.useLayoutEffect(() => {
		if (target) measure()
	}, [target])

	// What lies on the area only once it is measured, such as a plan, is there now.
	const isMeasured = measured !== undefined
	React.useLayoutEffect(() => {
		if (isMeasured) measure({ isArriving: true })
	}, [isMeasured])

	const glideFrom = glide?.from
	React.useEffect(() => {
		if (!glideFrom) return
		let start: number | undefined
		let request = requestAnimationFrame(function step(now) {
			start ??= now
			const progress = (now - start) / GLIDE_TIME
			setGlide((current) => {
				if (current?.from !== glideFrom) return current
				return progress < 1 ? { from: glideFrom, progress } : undefined
			})
			if (progress < 1) request = requestAnimationFrame(step)
		})
		return () => cancelAnimationFrame(request)
	}, [glideFrom])

	React.useEffect(() => {
		const area = areaRef.current
		const picture = area?.querySelector('img')
		if (!area) return

		function handleMeasure() {
			measure()
		}
		function handleWheel(event: WheelEvent) {
			zoomByWheel(event)
		}

		const observer = new ResizeObserver(handleMeasure)
		observer.observe(area)
		if (coverRef?.current) observer.observe(coverRef.current)
		picture?.addEventListener('load', handleMeasure)
		// React's own wheel listener is passive and can't keep the browser from zooming the page.
		area.addEventListener('wheel', handleWheel, { passive: false })
		return () => {
			observer.disconnect()
			picture?.removeEventListener('load', handleMeasure)
			area.removeEventListener('wheel', handleWheel)
		}
	}, [coverRef])

	function zoom(direction: 'in' | 'out') {
		if (!frame) return
		change(({ scale, least = frame.fitted }) => ({
			scale: nextScale(scale, direction, { ...frame, fitted: Math.min(least, frame.fitted) }),
		}))
	}

	function fit() {
		setGlide(undefined)
		setMoved({})
	}

	// Back to the target, wherever the reader has moved the picture.
	function showTarget() {
		if (!moved || !seen) return
		startGlide(seen)
		setMoved(undefined)
	}

	function showIn(current: Measured, shown: Shown) {
		const view = restIn(current, moved, target)
		const next = showPart(view, shown.part, shown.readable, current.frame, current.coversOf)
		setMoved({ view: isFittedView(next, current.frame) ? undefined : next, shown })
	}

	// Brings a part of the picture into view, clear of what lies on the area and enlarged to at
	// least `readable` where it fits. What was opened with it can have resized the area just now, so
	// that is measured anew.
	function show(part: Box, readable: number) {
		const current = read()
		if (!current) return
		setMeasured(current)
		setGlide(undefined)
		showIn(current, { part, readable })
	}

	function handleKeyDown(event: React.KeyboardEvent) {
		// With one of these, the keys are the browser's own.
		if (event.ctrlKey || event.metaKey || event.altKey) return
		const by = ARROWS[event.key]
		if (by) change(() => ({ by }))
		else if (event.key === '+') zoom('in')
		else if (event.key === '-') zoom('out')
		else return
		event.preventDefault()
	}

	function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
		if (event.button !== 0) return
		pointersRef.current.set(event.pointerId, pointIn(event.currentTarget, event))
	}

	function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
		const pointers = pointersRef.current
		const from = pointers.get(event.pointerId)
		if (!from) return
		// It was released outside the area before it dragged anything.
		if (event.buttons === 0) {
			pointers.delete(event.pointerId)
			return
		}
		const to = pointIn(event.currentTarget, event)
		const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1]
		// Taken any earlier, the pointer would never click what lies on the picture.
		if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
			const start = event.pointerType === 'touch' ? TOUCH_DRAG_START : DRAG_START
			if (!other && distance(to, from) < start) return
			event.currentTarget.setPointerCapture(event.pointerId)
		}
		pointers.set(event.pointerId, to)

		if (!other) {
			change(() => ({ by: { x: to.x - from.x, y: to.y - from.y } }))
			return
		}
		const at = middle(from, other)
		const target = middle(to, other)
		const factor = distance(to, other) / Math.max(1, distance(from, other))
		change(({ scale }) => ({
			scale: scale * factor,
			at,
			by: { x: target.x - at.x, y: target.y - at.y },
		}))
	}

	function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
		pointersRef.current.delete(event.pointerId)
	}

	// The smaller end of a glide, so that nothing small is drawn while it is under way.
	const steadyScale = rest && Math.min(rest.scale, glide?.from.scale ?? rest.scale)
	const isWhole = !frame || !rest || isWholeView(rest, frame)
	const visible = frame && seen && visiblePart(seen, frame)
	const wholeScale = measured && restIn(measured, undefined, target && {}).scale
	return {
		areaRef,
		areaProps: {
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerEnd,
			onPointerCancel: handlePointerEnd,
		},
		handleKeyDown,
		zoom,
		fit,
		show,
		showTarget,
		// The view at rest: a glide counts as having arrived.
		scale: rest?.scale,
		isFitted: !frame || !rest || isFittedView(rest, frame),
		isWhole,
		isSmallest: !frame || !rest || isSmallestView(rest, frame),
		isLargest: frame !== undefined && rest !== undefined && rest.scale >= frame.largest,
		// What the reader sees, at every step of a glide.
		visible,
		// What lies on the area now, in pixels of the screen.
		covers: (visible && measured?.coversOf?.(visible, isWhole)) ?? [],
		visibleScale: seen?.scale,
		steadyScale,
		isCloseUp:
			!isWhole &&
			steadyScale !== undefined &&
			wholeScale !== undefined &&
			steadyScale > wholeScale * CLOSE_UP,
		pictureStyle: frame &&
			seen && {
				width: frame.picture.width * seen.scale,
				height: frame.picture.height * seen.scale,
				transform: `translate(calc(-50% + ${seen.x}px), calc(-50% + ${seen.y}px))`,
			},
	}
}

export type PictureZoom = ReturnType<typeof usePictureZoom>
