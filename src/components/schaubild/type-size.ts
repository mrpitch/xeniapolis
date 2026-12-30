import type { SceneNode } from '@/lib/content'

// How large the type of a label must be on the screen to be drawn, in pixels. Smaller, it is
// a grey smear that hides the structure of the sheet.
const MIN_LABEL_SIZE = 6.5

// How large the smallest label of a scene can get, in pixels.
const COMFORTABLE_LABEL_SIZE = 12

// The least a sheet can be enlarged, however large its labels are.
const MIN_LARGEST_SCALE = 4

function toPixels(points: number): number {
	return (points * 96) / 72
}

// The size of the largest words of a label, in pixels of the sheet; undefined without any.
// The largest decide, so that a heading never disappears with the small print below it.
function labelSize(node: SceneNode): number | undefined {
	if (node.kind !== 'shape' || !node.text) return undefined
	const sizes = node.text.paragraphs
		.flatMap(({ runs }) => runs)
		.filter(({ text }) => text.trim() !== '')
		.map(({ size }) => size)
	return sizes.length > 0 ? toPixels(Math.max(...sizes)) * node.scale : undefined
}

// Whether the label of a node is large enough to read on a sheet drawn at this scale.
function isLabelReadable(node: SceneNode, sheetScale: number): boolean {
	const size = labelSize(node)
	return size !== undefined && size * sheetScale >= MIN_LABEL_SIZE
}

// How far a sheet can be enlarged: until its smallest label is comfortable to read. An
// embedded slide can hold another one, so that can be more than a thousand times its size.
function largestScale(nodes: readonly SceneNode[]): number {
	const sizes = nodes.map(labelSize).filter((size) => size !== undefined)
	return Math.max(MIN_LARGEST_SCALE, COMFORTABLE_LABEL_SIZE / Math.min(...sizes))
}

export { isLabelReadable, largestScale, toPixels }
