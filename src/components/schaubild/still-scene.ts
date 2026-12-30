import type { Scene, SceneNode } from '@/lib/content'

import { toPixels } from './to-pixels'

// About the width of a still picture on the page, in pixels.
const STILL_WIDTH = 400
const MIN_NODE_SIZE = 2
const MIN_TYPE_SIZE = 5

// A scene without what a small still picture can't show (issue #373): a node too small to
// see, and the words of one whose largest type is too small to read. A sheet can
// hold hundreds of both, and an overview draws many sheets on one page. The picture only
// leads to the page of the Schaubild, whose drawing keeps everything (ADR-0009).
function stillScene(scene: Scene): Scene {
	const zoom = STILL_WIDTH / scene.width

	function stillNode(node: SceneNode): SceneNode[] {
		if (Math.max(node.width, node.height) * zoom < MIN_NODE_SIZE) return []
		if (node.kind !== 'shape' || !node.text) return [node]
		const sizes = node.text.paragraphs.flatMap(({ runs }) => runs.map(({ size }) => size))
		if (toPixels(Math.max(...sizes)) * node.scale * zoom >= MIN_TYPE_SIZE) return [node]
		// Without its words, a form that has neither fill nor line is nothing.
		return node.fill || node.line ? [{ ...node, text: undefined }] : []
	}

	return { ...scene, nodes: scene.nodes.flatMap(stillNode) }
}

export { stillScene }
