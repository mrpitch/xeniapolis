import type { Scene } from '@/lib/content'

// The width of the largest still picture of a sheet on a page, on the overview, in pixels.
const STILL_WIDTH = 400

// So that a picture stays sharp on a dense screen.
const PIXEL_RATIO = 2

// Where the small version of a scene's picture lies, beside the full one: "bild.webp" is
// "klein/bild.webp" (issue #356). A drawing in vectors has none, it is small already.
function smallImageSrc(src: string): string {
	return src.toLowerCase().endsWith('.svg') ? src : `klein/${src}`
}

// How large each picture of a scene that has a small version stands on a still picture, in its
// pixels. One that stands on the sheet more than once counts with its largest place.
function smallImageSizes({ width: sheetWidth, nodes }: Pick<Scene, 'width' | 'nodes'>) {
	const zoom = (STILL_WIDTH / sheetWidth) * PIXEL_RATIO
	const sizes = new Map<string, { width: number; height: number }>()
	for (const node of nodes) {
		if (node.kind !== 'image' || smallImageSrc(node.src) === node.src) continue
		const known = sizes.get(node.src)
		sizes.set(node.src, {
			width: Math.max(known?.width ?? 1, Math.ceil(node.width * zoom)),
			height: Math.max(known?.height ?? 1, Math.ceil(node.height * zoom)),
		})
	}
	return sizes
}

// The scene with the small version of every picture. The stage keeps the full ones, because the
// reader zooms in there.
function withSmallImages(scene: Scene): Scene {
	return {
		...scene,
		nodes: scene.nodes.map((node) =>
			node.kind === 'image' ? { ...node, src: smallImageSrc(node.src) } : node,
		),
	}
}

export { smallImageSizes, smallImageSrc, STILL_WIDTH, withSmallImages }
