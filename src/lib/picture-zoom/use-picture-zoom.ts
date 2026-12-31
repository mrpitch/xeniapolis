import * as React from 'react'

import type { Box, Point, Size } from './box'
import {
	type CoversOf,
	fittedScale,
	isFittedView,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	showPart,
	visiblePart,
} from './move-picture'

// How far an arrow key moves the picture.
const KEY_STEP = 80

// The largest scale of a picture; above it, it only gets blurred.
const MAX_PICTURE_SCALE = 4

// How far a pointer moves until it drags the picture. Less is a click on something that lies on it.
const DRAG_START = 4

// How far the wheel turns until the scale has grown about 2.7 times: a turn of it comes in
// larger numbers than a pinch.
const PINCH_TRAVEL = 100
const WHEEL_TRAVEL = 400

// Firefox counts the turn of a mouse wheel in lines, three where others say 120px.
const LINE_HEIGHT = 40

interface PictureZoomOptions {
	// The size of a drawing. It stays sharp, so it fills the area and grows up to its own
	// `largest` scale, and it is all the area is for, so the plain wheel zooms it too. Without
	// it the picture is the <img> in the area, never fitted larger than it is.
	drawing?: Size & { readonly largest: number }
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
export function usePictureZoom({ drawing }: PictureZoomOptions = {}) {
	const areaRef = React.useRef<HTMLDivElement>(null)
	const pointersRef = React.useRef(new Map<number, Point>())
	const [frame, setFrame] = React.useState<PictureFrame>()
	// Undefined until the reader enlarges the picture, and again once it shows whole. So a
	// resize fits it to the new window.
	const [zoomed, setZoomed] = React.useState<PictureView>()

	function viewIn(currentFrame: PictureFrame, current: PictureView | undefined): PictureView {
		if (!current) return { scale: currentFrame.fitted, x: 0, y: 0 }
		return movePicture(current, {}, currentFrame)
	}

	function changeView(toView: (view: PictureView, currentFrame: PictureFrame) => PictureView) {
		if (!frame) return
		setZoomed((current) => {
			const next = toView(viewIn(frame, current), frame)
			return isFittedView(next, frame) ? undefined : next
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

	function readFrame(): PictureFrame | undefined {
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
			picture: size,
			area: { width, height },
			fitted: drawing ? whole : Math.min(1, whole),
			largest: drawing ? Math.max(drawing.largest, whole) : MAX_PICTURE_SCALE,
		}
	}

	const measure = React.useEffectEvent(() => {
		const current = readFrame()
		if (current) setFrame(current)
	})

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
		picture?.addEventListener('load', handleMeasure)
		// React's own wheel listener is passive and can't keep the browser from zooming the page.
		area.addEventListener('wheel', handleWheel, { passive: false })
		return () => {
			observer.disconnect()
			picture?.removeEventListener('load', handleMeasure)
			area.removeEventListener('wheel', handleWheel)
		}
	}, [])

	function zoom(direction: 'in' | 'out') {
		if (!frame) return
		change(({ scale }) => ({ scale: nextScale(scale, direction, frame) }))
	}

	function fit() {
		setZoomed(undefined)
	}

	// Brings a part of the picture into view, clear of what lies on the area and enlarged to at
	// least `readable` where it fits. What was opened with it can have resized the area just now, so
	// that is measured anew.
	function show(part: Box, readable: number, coversOf?: CoversOf) {
		const current = readFrame()
		if (!current) return
		setFrame(current)
		const next = showPart(viewIn(current, zoomed), part, readable, current, coversOf)
		setZoomed(isFittedView(next, current) ? undefined : next)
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
			if (!other && distance(to, from) < DRAG_START) return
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

	const view = frame && viewIn(frame, zoomed)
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
		scale: view?.scale,
		isFitted: !frame || !view || isFittedView(view, frame),
		isLargest: frame !== undefined && view !== undefined && view.scale >= frame.largest,
		visible: frame && view && visiblePart(view, frame),
		pictureStyle: frame &&
			view && {
				width: frame.picture.width * view.scale,
				height: frame.picture.height * view.scale,
				transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))`,
			},
	}
}

export type PictureZoom = ReturnType<typeof usePictureZoom>
