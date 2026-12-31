import { expect, it } from 'vitest'

import { sceneSchema } from '@/lib/content'

import { placeOutline } from './place-outline'

const [node] = sceneSchema.parse({
	width: 1000,
	height: 500,
	background: '#000000',
	nodes: [
		{ kind: 'shape', id: 'a', shape: 'rect', x: 100, y: 50, width: 60, height: 20, rotation: 90 },
	],
}).nodes

it('lies around the middle of the node, and nowhere while that is out of view', () => {
	expect(placeOutline(node, { x: 80, y: 0, width: 200, height: 100 }, 2)).toEqual({
		middle: { left: 100, top: 120, rotate: '90deg' },
		size: { width: 120, height: 40 },
	})
	// Turned, its end still reaches into the stage.
	expect(placeOutline(node, { x: 0, y: 85, width: 200, height: 100 }, 2)).toBeDefined()
	expect(placeOutline(node, { x: 0, y: 200, width: 200, height: 100 }, 2)).toBeUndefined()
})
