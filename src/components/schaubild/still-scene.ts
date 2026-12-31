import type { Scene, SceneNode } from '@/lib/content'

import { labelSize } from './type-size'

// About the width of a still picture on the overview, in pixels.
const STILL_WIDTH = 400
// The same in the strip of a group (gruppen-leiste.tsx).
const STRIP_WIDTH = 220
// The longer side of the plan on the stage (blatt-plan.tsx).
const PLAN_LENGTH = 160
const MIN_NODE_SIZE = 2
const MIN_TYPE_SIZE = 5

// A scene without what a small still picture can't show (issue #373): a node too small to
// see, and the words of one whose largest type is too small to read in the Kartei drawing,
// which every still picture is but the plan beside the original one. A sheet can hold hundreds
// of both, and an overview draws many sheets on one page. The drawing on the stage keeps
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

// How wide the plan of a sheet is. A tall sheet is as high as a broad one is wide, so that its
// plan fits the lowest stage.
function planWidth({ width, height }: Pick<Scene, 'width' | 'height'>): number {
	return PLAN_LENGTH * Math.min(1, width / height)
}

export { planWidth, stillScene, STRIP_WIDTH }
