import type { Scene, SceneNode } from '@/lib/content'

import { labelSize } from './type-size'

// About the width of a still picture on the overview, in pixels.
const STILL_WIDTH = 400
// The same in the strip of a group (gruppen-leiste.tsx).
const STRIP_WIDTH = 220
const MIN_NODE_SIZE = 2
const MIN_TYPE_SIZE = 5

// A scene without what a small still picture can't show (issue #373): a node too small to
// see, and the words of one whose largest type is too small to read in the Kartei drawing,
// which every still picture is. A sheet can hold hundreds of both, and an overview draws many
// sheets on one page. The picture only leads to the page of the Schaubild, whose drawing keeps
// everything (ADR-0009). `stillWidth` is about the width of the picture on the page.
function stillScene(scene: Scene, stillWidth = STILL_WIDTH): Scene {
	const zoom = stillWidth / scene.width

	function stillNode(node: SceneNode): SceneNode[] {
		if (Math.max(node.width, node.height) * zoom < MIN_NODE_SIZE) return []
		if (node.kind !== 'shape' || !node.text) return [node]
		if ((labelSize(node, 'kartei') ?? 0) * zoom >= MIN_TYPE_SIZE) return [node]
		// Without its words, a form that has neither fill nor line is nothing.
		return node.fill || node.line ? [{ ...node, text: undefined }] : []
	}

	return { ...scene, nodes: scene.nodes.flatMap(stillNode) }
}

export { stillScene, STRIP_WIDTH }
