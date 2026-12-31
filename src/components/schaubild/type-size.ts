import type { SceneNode } from '@/lib/content'

import type { Look } from './kartei-look'
import { karteiLook } from './kartei-look'
import { toPixels } from './to-pixels'

// How large the type of a label must be on the screen to be drawn, in pixels. Smaller, it is
// a grey smear that hides the structure of the sheet.
const MIN_LABEL_SIZE = 6.5

// How large a label is that the stage leads to, and how large the smallest one of a scene can
// get, in pixels.
const COMFORTABLE_LABEL_SIZE = 12

// The least a sheet can be enlarged, however large its labels are.
const MIN_LARGEST_SCALE = 4

// The size of the largest words of a label, in pixels of the sheet; undefined without any.
// The largest decide, so that a heading never disappears with the small print below it.
function labelSize(node: SceneNode, look: Look): number | undefined {
	if (node.kind !== 'shape' || !node.text) return undefined
	const sizes = node.text.paragraphs
		.flatMap(({ runs }) => runs)
		.filter(({ text }) => text.trim() !== '')
		.map(({ size }) => size)
	if (sizes.length === 0) return undefined
	const faceScale = look === 'kartei' ? karteiLook(node).face.scale : 1
	return toPixels(Math.max(...sizes)) * node.scale * faceScale
}

// Whether the label of a node is large enough to read on a sheet drawn at this scale.
function isLabelReadable(node: SceneNode, sheetScale: number, look: Look): boolean {
	const size = labelSize(node, look)
	return size !== undefined && size * sheetScale >= MIN_LABEL_SIZE
}

// The scale of the sheet from which the label of a node is comfortable to read.
function comfortableScale(node: SceneNode, look: Look): number {
	const size = labelSize(node, look)
	return size === undefined ? 0 : COMFORTABLE_LABEL_SIZE / size
}

// How far a sheet can be enlarged: until its smallest label is comfortable to read. An
// embedded slide can hold another one, so that can be more than a thousand times its size. The type of the Kartei
// drawing is the smaller one, and both drawings share this limit.
function largestScale(nodes: readonly SceneNode[]): number {
	const sizes = nodes.map((node) => labelSize(node, 'kartei')).filter((size) => size !== undefined)
	return Math.max(MIN_LARGEST_SCALE, COMFORTABLE_LABEL_SIZE / Math.min(...sizes))
}

export { comfortableScale, isLabelReadable, labelSize, largestScale }
