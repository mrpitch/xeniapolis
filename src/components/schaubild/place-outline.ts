import type { SceneNode } from '@/lib/content'
import type { Box, Size } from '@/lib/picture-zoom'

interface OutlinePlace {
	// The middle of the node on the stage, which it is turned around.
	readonly middle: { readonly left: number; readonly top: number; readonly rotate: string }
	readonly size: Size
}

// Where the outline of a node lies on the stage, in pixels of the screen; undefined while the
// node is out of view.
function placeOutline(
	{ x, y, width, height, rotation }: SceneNode,
	visible: Box,
	scale: number,
): OutlinePlace | undefined {
	const left = (x + width / 2 - visible.x) * scale
	const top = (y + height / 2 - visible.y) * scale
	// Its outermost point at any rotation.
	const reach = (Math.hypot(width, height) / 2) * scale
	const isInView =
		left > -reach &&
		top > -reach &&
		left < visible.width * scale + reach &&
		top < visible.height * scale + reach
	if (!isInView) return undefined
	return {
		middle: { left, top, rotate: `${rotation}deg` },
		size: { width: width * scale, height: height * scale },
	}
}

export { type OutlinePlace, placeOutline }
