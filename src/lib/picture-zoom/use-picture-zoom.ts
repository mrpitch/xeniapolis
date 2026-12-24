import * as React from 'react'

import {
	fittedScale,
	MAX_SCALE,
	movePicture,
	nextScale,
	type PictureFrame,
	type PictureMove,
	type PictureView,
	type Point,
} from './move-picture'

// How far an arrow key moves the picture.
const KEY_STEP = 80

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

// Zooms and moves the one picture in an area: by buttons, by keys, with one pointer
// that drags and with two that pinch. The padding of the area is the space around the
// whole picture; an enlarged one fills the area to its edges.
export function usePictureZoom() {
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

	function change(toMove: (view: PictureView) => PictureMove) {
		if (!frame) return
		setZoomed((current) => {
			const view = viewIn(frame, current)
			const next = movePicture(view, toMove(view), frame)
			return next.scale > frame.fitted ? next : undefined
		})
	}

	const zoomByWheel = React.useEffectEvent((event: WheelEvent) => {
		const area = areaRef.current
		// A pinch on a touchpad arrives as a wheel with Ctrl.
		if (!area || !event.ctrlKey) return
		event.preventDefault()
		const at = pointIn(area, event)
		change(({ scale }) => ({ scale: scale * Math.exp(-event.deltaY / 100), at }))
	})

	React.useEffect(() => {
		const area = areaRef.current
		const picture = area?.querySelector('img')
		if (!area || !picture) return

		function handleMeasure() {
			if (!area || !picture?.naturalWidth) return
			const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(area)
			const { clientWidth: width, clientHeight: height } = area
			const size = { width: picture.naturalWidth, height: picture.naturalHeight }
			setFrame({
				picture: size,
				area: { width, height },
				fitted: fittedScale(size, {
					width: width - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight),
					height: height - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom),
				}),
			})
		}
		function handleWheel(event: WheelEvent) {
			zoomByWheel(event)
		}

		const observer = new ResizeObserver(handleMeasure)
		observer.observe(area)
		picture.addEventListener('load', handleMeasure)
		// React's own wheel listener is passive and can't keep the browser from zooming the page.
		area.addEventListener('wheel', handleWheel, { passive: false })
		return () => {
			observer.disconnect()
			picture.removeEventListener('load', handleMeasure)
			area.removeEventListener('wheel', handleWheel)
		}
	}, [])

	function zoom(direction: 'in' | 'out') {
		if (!frame) return
		change(({ scale }) => ({ scale: nextScale(scale, direction, frame.fitted) }))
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
		event.currentTarget.setPointerCapture(event.pointerId)
		pointersRef.current.set(event.pointerId, pointIn(event.currentTarget, event))
	}

	function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
		const pointers = pointersRef.current
		const from = pointers.get(event.pointerId)
		if (!from) return
		const to = pointIn(event.currentTarget, event)
		const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1]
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
		scale: view?.scale,
		isFitted: !frame || !view || view.scale <= frame.fitted,
		isLargest: view !== undefined && view.scale >= MAX_SCALE,
		pictureStyle: frame &&
			view && {
				width: frame.picture.width * view.scale,
				height: frame.picture.height * view.scale,
				transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))`,
			},
	}
}
